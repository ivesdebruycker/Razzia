import { randomBytes, scryptSync } from "crypto"
import fs from "fs"
import { StatusCodes } from "http-status-codes"
import { afterEach, beforeEach, describe, expect, it } from "vitest"
import type { SessionResponse } from "@razzia/common/types/auth"
import { SESSION_ROLES } from "@razzia/common/constants"
import { app } from "@razzia/socket/app"
import { getPath, initConfig, saveResult } from "@razzia/socket/services/config"
import { setIo } from "@razzia/socket/services/io"
import Registry from "@razzia/socket/services/registry"
import { createFakeIo } from "@razzia/socket/test/fake-io"
import { createQuestion, createQuizz } from "@razzia/socket/test/fixtures"

const PASSWORDS = { alice: "alice-password", bob: "bob-password" }
const PNG_BYTES = Buffer.from(
  "89504e470d0a1a0a0000000d4948445200000001000000010806000000",
  "hex",
)

const hash = (password: string) => {
  const salt = randomBytes(16)

  return `scrypt:${salt.toString("hex")}:${scryptSync(password, salt, 64).toString("hex")}`
}

const writeAccounts = (names: Array<keyof typeof PASSWORDS>) => {
  fs.writeFileSync(
    getPath("users.json"),
    JSON.stringify(
      names.map((username) => ({
        username,
        passwordHash: hash(PASSWORDS[username]),
      })),
    ),
  )
}

const request = (path: string, method = "GET", token = "", body?: unknown) =>
  app.request(`/api${path}`, {
    method,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  })

const json = async <T>(response: Response | Promise<Response>) =>
  (await (await response).json()) as T

const login = (body: unknown, token = "") =>
  json<SessionResponse>(request("/auth/manager", "POST", token, body))

const loginAs = (username: keyof typeof PASSWORDS, token = "") =>
  login({ username, password: PASSWORDS[username] }, token)

const quizz = createQuizz([createQuestion()])

beforeEach(() => {
  setIo(createFakeIo().io)
  fs.rmSync(getPath(), { recursive: true, force: true })
  initConfig()
  writeAccounts(["alice", "bob"])
})

afterEach(() => {
  Registry.getInstance()
    .getAllGames()
    .forEach((game) => {
      Registry.getInstance().removeGame(game.gameId)
    })
})

describe("manager accounts", () => {
  it("tells the login page whether accounts exist", async () => {
    expect(await json(request("/auth/config"))).toEqual({ hasAccounts: true })

    fs.rmSync(getPath("users.json"))

    expect(await json(request("/auth/config"))).toEqual({ hasAccounts: false })
  })

  it("logs in with the matching username and password only", async () => {
    expect((await loginAs("alice")).role).toBe(SESSION_ROLES.MANAGER)

    const refused = [
      { username: "alice", password: PASSWORDS.bob },
      { username: "alice", password: "test-password" },
      { username: "carol", password: PASSWORDS.alice },
      { username: "../bob", password: PASSWORDS.bob },
      { password: PASSWORDS.alice },
    ]

    for (const body of refused) {
      const response = await request("/auth/manager", "POST", "", body)

      expect(response.status).not.toBe(StatusCodes.OK)
      expect(await json(response)).toEqual({
        error: "errors:manager.invalidPassword",
      })
    }
  })

  it("refuses every account when the file is invalid", async () => {
    const { token } = await loginAs("alice")

    fs.writeFileSync(getPath("users.json"), "{ nope")

    expect((await request("/quizz", "GET", token)).status).toBe(
      StatusCodes.UNAUTHORIZED,
    )
  })

  it("closes the session of a removed account", async () => {
    const { token } = await loginAs("alice")

    expect((await request("/quizz", "GET", token)).status).toBe(StatusCodes.OK)

    writeAccounts(["bob"])

    expect((await request("/quizz", "GET", token)).status).toBe(
      StatusCodes.UNAUTHORIZED,
    )
  })

  it("keeps quizzes apart", async () => {
    const alice = (await loginAs("alice")).token
    const bob = (await loginAs("bob")).token
    const root = (await login({ password: "test-password" })).token
    const { id } = await json<{ id: string }>(
      request("/quizz", "POST", alice, quizz),
    )

    expect((await request(`/quizz/${id}`, "GET", alice)).status).toBe(
      StatusCodes.OK,
    )
    expect(await json(request("/quizz", "GET", bob))).toEqual({ quizz: [] })

    for (const other of [bob, root]) {
      const attempts = [
        request(`/quizz/${id}`, "GET", other),
        request(`/quizz/${id}`, "PATCH", other, quizz),
        request(`/quizz/${id}`, "DELETE", other),
        request("/games", "POST", other, { quizzId: id }),
      ]

      for (const attempt of attempts) {
        expect((await attempt).status).toBe(StatusCodes.NOT_FOUND)
      }
    }
  })

  it("keeps results apart", async () => {
    saveResult(
      {
        id: "result",
        gameMode: "quiz",
        subject: "Test",
        date: "2026-01-01T00:00:00.000Z",
        players: [],
        questions: [],
      },
      "alice",
    )

    const alice = (await loginAs("alice")).token
    const bob = (await loginAs("bob")).token

    expect((await request("/results/result", "GET", alice)).status).toBe(
      StatusCodes.OK,
    )
    expect(await json(request("/results", "GET", bob))).toEqual({ results: [] })
    expect((await request("/results/result", "DELETE", bob)).status).toBe(
      StatusCodes.NOT_FOUND,
    )
  })

  it("keeps the media libraries apart", async () => {
    const alice = (await loginAs("alice")).token
    const bob = (await loginAs("bob")).token
    const form = new FormData()

    form.append("file", new File([PNG_BYTES], "image.png"))

    const media = await json<{ name: string; url: string }>(
      app.request("/api/media", {
        method: "POST",
        headers: { Authorization: `Bearer ${alice}` },
        body: form,
      }),
    )

    expect(media.url).toBe(`/media/alice/${media.name}`)
    expect(fs.existsSync(getPath(`media/alice/${media.name}`))).toBe(true)
    expect(await json(request("/media", "GET", bob))).toEqual({ media: [] })
    expect((await request(`/media/${media.name}`, "DELETE", bob)).status).toBe(
      StatusCodes.NOT_FOUND,
    )
  })

  it("never hands a client id over to the next session", async () => {
    const alice = await loginAs("alice")
    const loggedOut = await json<SessionResponse>(
      request("/auth/logout", "POST", alice.token),
    )
    const bob = await loginAs("bob", loggedOut.token)
    const direct = await login({ password: "test-password" }, alice.token)

    expect(
      new Set([
        alice.clientId,
        loggedOut.clientId,
        bob.clientId,
        direct.clientId,
      ]).size,
    ).toBe(4)
  })
})
