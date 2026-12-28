import { randomBytes, scrypt, timingSafeEqual } from "crypto"
import fs from "fs"
import { promisify } from "util"
import type { ManagerAccount } from "@razzia/common/types/auth"
import { managerAccountsValidator } from "@razzia/common/validators/auth"
import { getPath } from "@razzia/socket/services/config"

const USERS_FILE = "users.json"
const KEY_LENGTH = 64

const scryptAsync = promisify<string, Buffer, number, Buffer>(scrypt)

// Compared against when the account does not exist, so that a login attempt
// takes as long as one for an existing account.
const DUMMY_HASH = `scrypt:${randomBytes(16).toString("hex")}:${randomBytes(KEY_LENGTH).toString("hex")}`

/**
 * Reads the accounts on every call, so adding or removing one applies without
 * a restart. An unreadable or invalid file gives access to nobody.
 */
export const getManagerAccounts = (): ManagerAccount[] => {
  const path = getPath(USERS_FILE)

  if (!fs.existsSync(path)) {
    return []
  }

  try {
    return managerAccountsValidator.parse(
      JSON.parse(fs.readFileSync(path, "utf-8")),
    )
  } catch (error) {
    console.error(`Invalid ${USERS_FILE}, no account can log in:`, error)

    return []
  }
}

export const hasManagerAccount = (username: string): boolean =>
  getManagerAccounts().some((account) => account.username === username)

export const verifyManagerAccount = async (
  username: string,
  password: string,
): Promise<boolean> => {
  const account = getManagerAccounts().find((a) => a.username === username)
  const [, salt, key] = (account?.passwordHash ?? DUMMY_HASH).split(":")
  const expected = Buffer.from(key, "hex")
  const actual = await scryptAsync(
    password,
    Buffer.from(salt, "hex"),
    expected.length,
  )

  return timingSafeEqual(actual, expected) && account !== undefined
}
