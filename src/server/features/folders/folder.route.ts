import { RESPONSE_STATUS } from "@/constants/response-status";
import { createSuccessResponse } from "@/server/common/utils/response-utils";
import { zodValidationHook } from "@/server/common/utils/zod-validation-hook";
import {
  CreateFolderRequestSchema,
  FolderIdParamSchema,
  MoveFolderRequestSchema,
  RenameFolderRequestSchema,
} from "@/shared/schemas/folders";
import type { Env } from "@/types/server";
import { zValidator } from "@hono/zod-validator";
import { Hono } from "hono";
import { folderGuard } from "./guards/folder.guard";
import * as folderService from "./services/folder.service";

const folderRoute = new Hono<Env>();

folderRoute.post(
  "/",
  zValidator("json", CreateFolderRequestSchema, zodValidationHook),
  async (c) => {
    const dto = c.req.valid("json");
    const result = await folderService.createFolder(
      c.var.db,
      c.var.user.id,
      dto,
    );

    return c.json(createSuccessResponse(RESPONSE_STATUS.CREATED, result), 201);
  },
);

folderRoute.patch(
  "/:id",
  zValidator("param", FolderIdParamSchema, zodValidationHook),
  zValidator("json", RenameFolderRequestSchema, zodValidationHook),
  folderGuard,
  async (c) => {
    const { id } = c.req.valid("param");
    const dto = c.req.valid("json");
    const result = await folderService.renameFolder(
      c.var.db,
      c.var.user.id,
      id,
      dto,
    );

    return c.json(createSuccessResponse(RESPONSE_STATUS.OK, result), 200);
  },
);

folderRoute.patch(
  "/:id/move",
  zValidator("param", FolderIdParamSchema, zodValidationHook),
  zValidator("json", MoveFolderRequestSchema, zodValidationHook),
  folderGuard,
  async (c) => {
    const { id } = c.req.valid("param");
    const dto = c.req.valid("json");
    const result = await folderService.moveFolder(
      c.var.db,
      c.var.user.id,
      id,
      dto,
    );

    return c.json(createSuccessResponse(RESPONSE_STATUS.OK, result), 200);
  },
);

folderRoute.delete(
  "/:id",
  zValidator("param", FolderIdParamSchema, zodValidationHook),
  folderGuard,
  async (c) => {
    const { id } = c.req.valid("param");
    const result = await folderService.deleteFolder(
      c.var.db,
      c.var.user.id,
      id,
    );

    return c.json(createSuccessResponse(RESPONSE_STATUS.OK, result), 200);
  },
);

export default folderRoute;
