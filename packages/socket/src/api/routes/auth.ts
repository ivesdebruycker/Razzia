import { zValidator } from "@hono/zod-validator"
import { Hono, type Context } from "hono"
import { JwtTokenExpired } from "hono/utils/jwt/types"
import { StatusCodes } from "http-status-codes"
import type { SessionClaims, SessionResponse } from "@razzia/common/types/auth"
import { SESSION_ROLES } from "@razzia/common/constants"
import {
  managerLoginValidator,
  sessionRequestValidator,
} from "@razzia/common/validators/auth"
import {
  DEFAULT_BODY_LIMIT,
  limitBody,
  readClaims,
} from "@razzia/socket/api/middleware"
import { i18nHook } from "@razzia/socket/api/validation"
import { managerPassword } from "@razzia/socket/env"
import {
  mintToken,
  newClientId,
  verifyIgnoringExpiry,
  verifyToken,
} from "@razzia/socket/services/auth"
import {
  getManagerAccounts,
  verifyManagerAccount,
} from "@razzia/socket/services/users"

const readRequestToken = async (c: Context): Promise<string | undefined> => {
  try {
    const result = sessionRequestValidator.safeParse(await c.req.json())

    if (result.success && result.data.token) {
      return result.data.token
    }
  } catch {
    /* Empty */
  }

  const header = c.req.header("Authorization")

  return header?.startsWith("Bearer ")
    ? header.slice("Bearer ".length)
    : undefined
}

const freshPlayerSession = (): Promise<SessionResponse> =>
  mintToken(newClientId(), SESSION_ROLES.PLAYER)

// Running games belong to a client id. An account never hands its client id over
// to the next session of the same browser, which may be someone else's.
const nextClientId = (claims?: SessionClaims): string =>
  claims && !claims.user ? claims.sub : newClientId()

const routes = new Hono()
  .use(limitBody(DEFAULT_BODY_LIMIT))
  .get("/config", (c) =>
    c.json({ hasAccounts: getManagerAccounts().length > 0 }),
  )
  .post("/session", async (c) => {
    const token = await readRequestToken(c)

    if (!token) {
      return c.json(await freshPlayerSession())
    }

    try {
      const claims = await verifyToken(token)

      return c.json({
        token,
        clientId: claims.sub,
        role: claims.role,
        expiresAt: claims.exp,
      } satisfies SessionResponse)
    } catch (error) {
      if (error instanceof JwtTokenExpired) {
        try {
          const claims = await verifyIgnoringExpiry(token)

          return c.json(
            await mintToken(nextClientId(claims), SESSION_ROLES.PLAYER),
          )
        } catch {
          /* Empty */
        }
      }

      return c.json(await freshPlayerSession())
    }
  })
  .post(
    "/manager",
    zValidator("json", managerLoginValidator, i18nHook),
    async (c) => {
      const { username, password } = c.req.valid("json")

      if (username) {
        if (!(await verifyManagerAccount(username, password))) {
          return c.json(
            { error: "errors:manager.invalidPassword" },
            StatusCodes.FORBIDDEN,
          )
        }

        return c.json(
          await mintToken(newClientId(), SESSION_ROLES.MANAGER, username),
        )
      }

      if (!managerPassword) {
        return c.json(
          { error: "errors:manager.passwordNotConfigured" },
          StatusCodes.FORBIDDEN,
        )
      }

      if (password !== managerPassword) {
        return c.json(
          { error: "errors:manager.invalidPassword" },
          StatusCodes.FORBIDDEN,
        )
      }

      const claims = await readClaims(c)

      return c.json(
        await mintToken(nextClientId(claims), SESSION_ROLES.MANAGER),
      )
    },
  )
  .post("/logout", async (c) => {
    const claims = await readClaims(c)

    if (!claims) {
      return c.json(
        { error: "errors:auth.unauthorized" },
        StatusCodes.UNAUTHORIZED,
      )
    }

    return c.json(await mintToken(nextClientId(claims), SESSION_ROLES.PLAYER))
  })

export const auth = routes
