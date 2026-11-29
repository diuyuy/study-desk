import { RESPONSE_STATUS } from "@/constants/response-status";
import { createSuccessResponse } from "@/server/common/utils/response-utils";
import { zodValidationHook } from "@/server/common/utils/zod-validation-hook";
import {
  CreateTodoRequestSchema,
  MoveTodoRequestSchema,
  TodoIdParamSchema,
  UpdateTodoRequestSchema,
} from "@/shared/schemas/todos";
import type { Env } from "@/types/server";
import { zValidator } from "@hono/zod-validator";
import { Hono } from "hono";
import { todoGuard } from "./guards/todo.guard";
import * as todoService from "./services/todo.service";

const todoRoute = new Hono<Env>();

todoRoute.get("/", async (c) => {
  const result = await todoService.getTodos(c.var.db, c.var.user.id);

  return c.json(createSuccessResponse(RESPONSE_STATUS.OK, result), 200);
});

todoRoute.post(
  "/",
  zValidator("json", CreateTodoRequestSchema, zodValidationHook),
  async (c) => {
    const dto = c.req.valid("json");
    const result = await todoService.createTodo(c.var.db, c.var.user.id, dto);

    return c.json(createSuccessResponse(RESPONSE_STATUS.CREATED, result), 201);
  },
);

todoRoute.patch(
  "/:id",
  zValidator("param", TodoIdParamSchema, zodValidationHook),
  zValidator("json", UpdateTodoRequestSchema, zodValidationHook),
  todoGuard,
  async (c) => {
    const { id } = c.req.valid("param");
    const dto = c.req.valid("json");
    const result = await todoService.updateTodo(
      c.var.db,
      c.var.user.id,
      id,
      dto,
    );

    return c.json(createSuccessResponse(RESPONSE_STATUS.OK, result), 200);
  },
);

todoRoute.patch(
  "/:id/move",
  zValidator("param", TodoIdParamSchema, zodValidationHook),
  zValidator("json", MoveTodoRequestSchema, zodValidationHook),
  todoGuard,
  async (c) => {
    const { id } = c.req.valid("param");
    const dto = c.req.valid("json");
    const result = await todoService.moveTodo(c.var.db, c.var.user.id, id, dto);

    return c.json(createSuccessResponse(RESPONSE_STATUS.OK, result), 200);
  },
);

todoRoute.delete("/completed", async (c) => {
  const result = await todoService.deleteCompletedTodos(
    c.var.db,
    c.var.user.id,
  );

  return c.json(createSuccessResponse(RESPONSE_STATUS.OK, result), 200);
});

todoRoute.delete(
  "/:id",
  zValidator("param", TodoIdParamSchema, zodValidationHook),
  todoGuard,
  async (c) => {
    const { id } = c.req.valid("param");
    const result = await todoService.deleteTodo(c.var.db, c.var.user.id, id);

    return c.json(createSuccessResponse(RESPONSE_STATUS.OK, result), 200);
  },
);

export default todoRoute;
