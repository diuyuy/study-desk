import { RESPONSE_STATUS } from "@/constants/response-status";
import { createSuccessResponse } from "@/server/common/utils/response-utils";
import { zodValidationHook } from "@/server/common/utils/zod-validation-hook";
import {
  BatchDeleteEntriesRequestSchema,
  BatchMoveEntriesRequestSchema,
  CreateNoteRequestSchema,
  MoveNoteRequestSchema,
  NoteIdParamSchema,
  UpdateNoteBasketRequestSchema,
  UpdateNoteRequestSchema,
} from "@/shared/schemas/notes";
import type { Env } from "@/types/server";
import { zValidator } from "@hono/zod-validator";
import { Hono } from "hono";
import { noteGuard } from "./guards/note.guard";
import * as noteBatchService from "./services/note-batch.service";
import * as noteService from "./services/note.service";

const noteRoute = new Hono<Env>();

noteRoute.get("/tree", async (c) => {
  const result = await noteService.getNoteTree(c.var.db, c.var.user.id);

  return c.json(createSuccessResponse(RESPONSE_STATUS.OK, result), 200);
});

noteRoute.get(
  "/:id",
  zValidator("param", NoteIdParamSchema, zodValidationHook),
  noteGuard,
  async (c) => {
    const { id } = c.req.valid("param");
    const result = await noteService.getNote(c.var.db, c.var.user.id, id);

    return c.json(createSuccessResponse(RESPONSE_STATUS.OK, result), 200);
  },
);

noteRoute.post(
  "/",
  zValidator("json", CreateNoteRequestSchema, zodValidationHook),
  async (c) => {
    const dto = c.req.valid("json");
    const result = await noteService.createNote(c.var.db, c.var.user.id, dto);

    return c.json(createSuccessResponse(RESPONSE_STATUS.CREATED, result), 201);
  },
);

// 탐색기에서 여러 노트·폴더를 한 번에 옮긴다. 하나라도 실패하면 아무것도 옮기지 않는다.
noteRoute.post(
  "/batch/move",
  zValidator("json", BatchMoveEntriesRequestSchema, zodValidationHook),
  async (c) => {
    const dto = c.req.valid("json");
    const result = await noteBatchService.batchMoveEntries(
      c.var.db,
      c.var.user.id,
      dto,
    );

    return c.json(createSuccessResponse(RESPONSE_STATUS.OK, result), 200);
  },
);

// 탐색기에서 여러 노트·폴더(하위 항목 포함)를 한 번에 지운다.
noteRoute.post(
  "/batch/delete",
  zValidator("json", BatchDeleteEntriesRequestSchema, zodValidationHook),
  async (c) => {
    const dto = c.req.valid("json");
    const result = await noteBatchService.batchDeleteEntries(
      c.var.db,
      c.var.user.id,
      dto,
    );

    return c.json(createSuccessResponse(RESPONSE_STATUS.OK, result), 200);
  },
);

noteRoute.patch(
  "/:id",
  zValidator("param", NoteIdParamSchema, zodValidationHook),
  zValidator("json", UpdateNoteRequestSchema, zodValidationHook),
  noteGuard,
  async (c) => {
    const { id } = c.req.valid("param");
    const dto = c.req.valid("json");
    const result = await noteService.updateNote(
      c.var.db,
      c.var.user.id,
      id,
      dto,
    );

    return c.json(createSuccessResponse(RESPONSE_STATUS.OK, result), 200);
  },
);

noteRoute.patch(
  "/:id/basket",
  zValidator("param", NoteIdParamSchema, zodValidationHook),
  zValidator("json", UpdateNoteBasketRequestSchema, zodValidationHook),
  noteGuard,
  async (c) => {
    const { id } = c.req.valid("param");
    const dto = c.req.valid("json");
    const result = await noteService.updateNoteBasket(
      c.var.db,
      c.var.user.id,
      id,
      dto,
    );

    return c.json(createSuccessResponse(RESPONSE_STATUS.OK, result), 200);
  },
);

noteRoute.patch(
  "/:id/move",
  zValidator("param", NoteIdParamSchema, zodValidationHook),
  zValidator("json", MoveNoteRequestSchema, zodValidationHook),
  noteGuard,
  async (c) => {
    const { id } = c.req.valid("param");
    const dto = c.req.valid("json");
    const result = await noteService.moveNote(c.var.db, c.var.user.id, id, dto);

    return c.json(createSuccessResponse(RESPONSE_STATUS.OK, result), 200);
  },
);

noteRoute.delete(
  "/:id",
  zValidator("param", NoteIdParamSchema, zodValidationHook),
  noteGuard,
  async (c) => {
    const { id } = c.req.valid("param");
    const result = await noteService.deleteNote(c.var.db, c.var.user.id, id);

    return c.json(createSuccessResponse(RESPONSE_STATUS.OK, result), 200);
  },
);

export default noteRoute;
