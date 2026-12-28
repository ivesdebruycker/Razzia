import z from "zod"
import { SESSION_ROLES } from "@razzia/common/constants"

export const usernameValidator = z
  .string()
  .trim()
  .min(1, "errors:auth.usernameTooShort")
  .max(24, "errors:auth.usernameTooLong")
  .refine(
    (value) => /[\p{L}\p{N}\p{S}\p{P}]/u.test(value),
    "errors:auth.usernameTooShort",
  )

export const inviteCodeValidator = z
  .string()
  .length(6, "errors:auth.invalidInviteCode")

/** Also used as a folder name, so it must stay free of dots and slashes. */
export const managerUsernameValidator = z
  .string()
  .trim()
  .toLowerCase()
  .regex(/^[a-z0-9][a-z0-9_-]{0,31}$/u, "errors:manager.invalidPassword")

export const managerAccountsValidator = z.array(
  z.object({
    username: managerUsernameValidator,
    passwordHash: z.string().regex(/^scrypt:[0-9a-f]{32}:[0-9a-f]{128}$/u),
  }),
)

export const sessionClaimsValidator = z.object({
  sub: z.string().min(1),
  role: z.enum(SESSION_ROLES),
  user: managerUsernameValidator.optional(),
  iat: z.number(),
  exp: z.number(),
})

export const joinTicketClaimsValidator = z.object({
  sub: z.string().min(1),
  gameId: z.string().min(1),
  username: usernameValidator.optional(),
  iat: z.number(),
  exp: z.number(),
})

export const managerLoginValidator = z.object({
  username: managerUsernameValidator.optional(),
  password: z.string().min(1, "errors:manager.invalidPassword"),
})

export const sessionRequestValidator = z.object({
  token: z.string().optional(),
})
