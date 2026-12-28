import fs from "fs"
import { nanoid } from "nanoid"
import { join, resolve } from "path"
import type {
  GameResult,
  GameResultMeta,
  QuizzMode,
  QuizzWithId,
} from "@razzia/common/types/game"
import { EXAMPLE_QUIZZ, QUIZZ_MODES } from "@razzia/common/constants"
import {
  normalizeLegacyQuizz,
  quizzValidator,
} from "@razzia/common/validators/quizz"
import { invalidInput, notFound } from "@razzia/socket/services/errors"
import { normalizeFilename } from "@razzia/socket/utils/file"

const inContainerPath = process.env.CONFIG_PATH

export const getPath = (path = "") =>
  inContainerPath
    ? resolve(inContainerPath, path)
    : resolve(process.cwd(), "../../config", path)

/** Every account has its own folder, the MANAGER_PASSWORD login uses the root. */
const getUserPath = (path: string, user?: string) =>
  user ? getPath(join("users", user, path)) : getPath(path)

const readJson = (filePath: string): Record<string, unknown> | null => {
  try {
    return JSON.parse(fs.readFileSync(filePath, "utf-8")) as Record<
      string,
      unknown
    >
  } catch {
    return null
  }
}

// Lstat (not stat) so a symlink planted in the config dir is skipped instead
// of followed outside it.
const listJsonFiles = (dirPath: string): string[] =>
  fs.readdirSync(dirPath).filter((file) => {
    if (!file.endsWith(".json")) {
      return false
    }

    try {
      return fs.lstatSync(join(dirPath, file)).isFile()
    } catch {
      return false
    }
  })

const resolveFileId = (dirPath: string, file: string): string => {
  const data = readJson(join(dirPath, file))

  return typeof data?.id === "string" ? data.id : file.replace(/\.json$/u, "")
}

// Never builds a path from `id` — avoids path traversal by construction.
const findFileById = (dirPath: string, id: string): string | undefined => {
  if (!fs.existsSync(dirPath)) {
    return undefined
  }

  return listJsonFiles(dirPath).find(
    (file) => resolveFileId(dirPath, file) === id,
  )
}

const requireFileById = (dirPath: string, id: string, key: string): string => {
  const file = findFileById(dirPath, id)

  if (!file) {
    throw notFound(key)
  }

  return join(dirPath, file)
}

export const initConfig = () => {
  const isConfigFolderExists = fs.existsSync(getPath())

  if (!isConfigFolderExists) {
    fs.mkdirSync(getPath())
  }

  const isQuizzExists = fs.existsSync(getPath("quizz"))

  if (!isQuizzExists) {
    fs.mkdirSync(getPath("quizz"))

    fs.writeFileSync(
      getPath("quizz/example.json"),
      JSON.stringify({ id: nanoid(), ...EXAMPLE_QUIZZ }, null, 2),
    )
  }
}

const subjectCollator = new Intl.Collator(undefined, {
  numeric: true,
  sensitivity: "base",
})

export const getQuizzMeta = (user?: string) =>
  getQuizz(user)
    .map(({ id, subject }) => ({ id, subject }))
    .sort((a, b) => subjectCollator.compare(a.subject, b.subject))

export const getQuizzById = (id: string, user?: string): QuizzWithId => {
  const quizz = getQuizz(user).find((q) => q.id === id)

  if (!quizz) {
    throw notFound("errors:quizz.notFound")
  }

  return quizz
}

export const getQuizz = (user?: string): QuizzWithId[] => {
  const quizzPath = getUserPath("quizz", user)
  const isExists = fs.existsSync(quizzPath)

  if (!isExists) {
    return []
  }

  try {
    const files = listJsonFiles(quizzPath)

    const quizz: QuizzWithId[] = files.flatMap((file) => {
      const filePath = join(quizzPath, file)
      const data = readJson(filePath)

      if (!data) {
        console.warn(`Invalid quizz config "${file}": unreadable`)

        return []
      }

      const result = quizzValidator.safeParse(normalizeLegacyQuizz(data))

      if (!result.success) {
        console.warn(`Invalid quizz config "${file}":`, result.error.issues)

        return []
      }

      if (typeof data.id === "string") {
        return [{ id: data.id, ...result.data }]
      }

      const id = nanoid()

      fs.writeFileSync(
        filePath,
        JSON.stringify({ id, ...result.data }, null, 2),
      )

      return [{ id, ...result.data }]
    })

    return quizz
  } catch (error) {
    console.error("Failed to read quizz config:", error)

    return []
  }
}

export const updateQuizz = (
  id: string,
  data: unknown,
  user?: string,
): { id: string } => {
  const result = quizzValidator.safeParse(data)

  if (!result.success) {
    throw invalidInput(result.error.issues[0].message)
  }

  const file = requireFileById(
    getUserPath("quizz", user),
    id,
    "errors:quizz.notFound",
  )

  fs.writeFileSync(file, JSON.stringify({ id, ...result.data }, null, 2))

  return { id }
}

export const deleteQuizz = (id: string, user?: string): void => {
  const file = requireFileById(
    getUserPath("quizz", user),
    id,
    "errors:quizz.notFound",
  )

  fs.unlinkSync(file)
}

export const saveResult = (data: GameResult, user?: string): void => {
  try {
    const resultsPath = getUserPath("results", user)

    fs.mkdirSync(resultsPath, { recursive: true })

    fs.writeFileSync(
      join(resultsPath, `${nanoid()}.json`),
      JSON.stringify(data, null, 2),
    )

    console.log(`Saved result for "${data.subject}"`)
  } catch (error) {
    console.error("Failed to save result:", error)
  }
}

/** Results written before survey mode have no `gameMode` field. */
type StoredResult = Omit<GameResult, "gameMode"> & { gameMode?: QuizzMode }

export const getResultsMeta = (user?: string): GameResultMeta[] => {
  const resultsPath = getUserPath("results", user)

  if (!fs.existsSync(resultsPath)) {
    return []
  }

  const readMeta = (file: string): GameResultMeta | null => {
    const data = readJson(join(resultsPath, file)) as StoredResult | null

    if (!data) {
      return null
    }

    try {
      return {
        id: data.id,
        gameMode: data.gameMode ?? QUIZZ_MODES.QUIZ,
        subject: data.subject,
        date: data.date,
        playerCount: data.players.length,
      }
    } catch {
      return null
    }
  }

  try {
    return listJsonFiles(resultsPath)
      .map(readMeta)
      .filter((meta): meta is GameResultMeta => meta !== null)
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
  } catch {
    return []
  }
}

export const getResultById = (id: string, user?: string): GameResult => {
  const file = requireFileById(
    getUserPath("results", user),
    id,
    "errors:result.notFound",
  )
  const data = readJson(file)

  if (!data) {
    throw notFound("errors:result.notFound")
  }

  const result = data as unknown as StoredResult

  return { ...result, gameMode: result.gameMode ?? QUIZZ_MODES.QUIZ }
}

export const deleteResult = (id: string, user?: string): void => {
  const file = requireFileById(
    getUserPath("results", user),
    id,
    "errors:result.notFound",
  )

  fs.unlinkSync(file)
}

export const saveQuizz = (data: unknown, user?: string): { id: string } => {
  const result = quizzValidator.safeParse(data)

  if (!result.success) {
    throw invalidInput(result.error.issues[0].message)
  }

  const id = nanoid()
  const quizzPath = getUserPath("quizz", user)
  const fileName = normalizeFilename(result.data.subject, { fallback: "quizz" })

  fs.mkdirSync(quizzPath, { recursive: true })
  fs.writeFileSync(
    join(quizzPath, `${fileName}.json`),
    JSON.stringify({ id, ...result.data }, null, 2),
  )

  return { id }
}
