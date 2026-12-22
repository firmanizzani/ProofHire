import { z } from "zod";
import { uuidSchema } from "./common";

export const reactivateApplicationParamsSchema = z.object({
  id: uuidSchema,
});

export const reactivateApplicationBodySchema = z.object({
  reason: z
    .string()
    .trim()
    .min(1, "Alasan reaktivasi wajib diisi.")
    .max(1000, "Alasan reaktivasi maksimal 1000 karakter."),
});
