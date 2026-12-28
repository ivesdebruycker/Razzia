import { StatusCodes } from "http-status-codes"
import { apiFactory } from "@razzia/socket/api/factory"
import { requireManager } from "@razzia/socket/api/middleware"
import {
  deleteResult,
  getResultById,
  getResultsMeta,
} from "@razzia/socket/services/config"

const routes = apiFactory
  .createApp()
  .use(requireManager)
  .get("/", (c) => c.json({ results: getResultsMeta(c.get("claims").user) }))
  .get("/:id", (c) =>
    c.json(getResultById(c.req.param("id"), c.get("claims").user)),
  )
  .delete("/:id", (c) => {
    deleteResult(c.req.param("id"), c.get("claims").user)

    return c.body(null, StatusCodes.NO_CONTENT)
  })

export const results = routes
