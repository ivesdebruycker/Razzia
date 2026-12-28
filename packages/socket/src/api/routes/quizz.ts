import { zValidator } from "@hono/zod-validator"
import { StatusCodes } from "http-status-codes"
import { quizzValidator } from "@razzia/common/validators/quizz"
import { apiFactory } from "@razzia/socket/api/factory"
import {
  limitBody,
  QUIZZ_BODY_LIMIT,
  requireManager,
} from "@razzia/socket/api/middleware"
import { i18nHook } from "@razzia/socket/api/validation"
import {
  deleteQuizz,
  getQuizzById,
  getQuizzMeta,
  saveQuizz,
  updateQuizz,
} from "@razzia/socket/services/config"

const routes = apiFactory
  .createApp()
  .use(requireManager)
  .use(limitBody(QUIZZ_BODY_LIMIT, "errors:quizz.tooLarge"))
  .get("/", (c) => c.json({ quizz: getQuizzMeta(c.get("claims").user) }))
  .get("/:id", (c) =>
    c.json(getQuizzById(c.req.param("id"), c.get("claims").user)),
  )
  .post("/", zValidator("json", quizzValidator, i18nHook), (c) =>
    c.json(
      saveQuizz(c.req.valid("json"), c.get("claims").user),
      StatusCodes.CREATED,
    ),
  )
  .patch("/:id", zValidator("json", quizzValidator, i18nHook), (c) =>
    c.json(
      updateQuizz(c.req.param("id"), c.req.valid("json"), c.get("claims").user),
    ),
  )
  .delete("/:id", (c) => {
    deleteQuizz(c.req.param("id"), c.get("claims").user)

    return c.body(null, StatusCodes.NO_CONTENT)
  })

export const quizz = routes
