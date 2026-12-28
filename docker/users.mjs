// Manages the manager accounts in config/users.json.
// Usage: docker exec -it <container> node /app/users.mjs <list|set|remove> [username]
import { randomBytes, scryptSync } from "node:crypto"
import fs from "node:fs"
import { join } from "node:path"
import { createInterface } from "node:readline"

const configPath = process.env.CONFIG_PATH ?? "/app/config"
const file = join(configPath, "users.json")
const MIN_PASSWORD_LENGTH = 8

const fail = (message) => {
  console.error(message)
  process.exit(1)
}

const read = () =>
  fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, "utf-8")) : []

const write = (users) => {
  const temporary = `${file}.tmp`
  const { uid, gid } = fs.statSync(configPath)

  fs.writeFileSync(temporary, `${JSON.stringify(users, null, 2)}\n`, {
    mode: 0o600,
  })
  fs.chownSync(temporary, uid, gid)
  fs.renameSync(temporary, file)
}

const readPassword = async () => {
  if (!process.stdin.isTTY) {
    const lines = createInterface({ input: process.stdin })

    for await (const line of lines) {
      return line
    }

    return ""
  }

  const ask = (question) =>
    new Promise((resolve) => {
      const prompt = createInterface({
        input: process.stdin,
        output: process.stdout,
        terminal: true,
      })

      prompt.question(question, (answer) => {
        prompt.close()
        process.stdout.write("\n")
        resolve(answer)
      })
      prompt._writeToOutput = () => undefined
    })

  process.stdout.write("Password: ")
  const password = await ask("")
  process.stdout.write("Repeat password: ")

  if ((await ask("")) !== password) {
    fail("The passwords do not match.")
  }

  return password
}

const [command, rawName] = process.argv.slice(2)
const username = rawName?.trim().toLowerCase()

if (command === "list") {
  console.log(
    read()
      .map((user) => user.username)
      .join("\n") || "No accounts yet.",
  )
  process.exit(0)
}

if (!["set", "remove"].includes(command) || !username) {
  fail("Usage: users.mjs <list|set|remove> [username]")
}

if (!/^[a-z0-9][a-z0-9_-]{0,31}$/u.test(username)) {
  fail("Use 1 to 32 letters, digits, - or _ for the username.")
}

const others = read().filter((user) => user.username !== username)

if (command === "remove") {
  write(others)
  console.log(`Removed "${username}". Its quizzes stay in users/${username}.`)
} else {
  const password = await readPassword()

  if (password.length < MIN_PASSWORD_LENGTH) {
    fail(`Use at least ${MIN_PASSWORD_LENGTH} characters for the password.`)
  }

  const salt = randomBytes(16)
  const key = scryptSync(password, salt, 64)
  const passwordHash = `scrypt:${salt.toString("hex")}:${key.toString("hex")}`

  write([...others, { username, passwordHash }])
  console.log(`Saved "${username}".`)
}
