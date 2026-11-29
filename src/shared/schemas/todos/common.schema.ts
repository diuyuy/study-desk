import { generateKeyBetween } from "fractional-indexing";
import z from "zod";

export {
  ErrorResponseSchema,
  SuccessReponseSchema as SuccessResponseSchema,
} from "@/shared/schemas/common.schema";

export const TodoStateSchema = z.enum(["TODO", "PROGRESS", "COMPLETE"]);

export const TodoIdParamSchema = z.object({
  id: z.uuid(),
});

export const TodoTitleSchema = z.string().trim().min(1).max(100000);

export const TodoDescriptionSchema = z
  .string()
  .trim()
  .max(100000)
  .nullable()
  .transform((value) => value || null);

export const TodoPositionSchema = z
  .string()
  .min(1)
  .max(256)
  .regex(/^[0-9A-Za-z]+$/)
  .refine((position) => {
    try {
      generateKeyBetween(position, null);
      return true;
    } catch {
      return false;
    }
  }, "유효한 할 일 정렬 키가 아닙니다.");

export const TodoSchema = z.object({
  id: z.uuid(),
  title: z.string(),
  description: z.string().nullable(),
  state: TodoStateSchema,
  position: z.string(),
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
});

export type TodoIdParamDto = z.infer<typeof TodoIdParamSchema>;
export type TodoDto = z.infer<typeof TodoSchema>;
