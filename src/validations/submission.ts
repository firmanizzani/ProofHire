import { z } from "zod";
import { uuidSchema } from "./common";

function isValidHttpUrl(value: string): boolean {
  try {
    const parsed = new URL(value);
    return (
      (parsed.protocol === "http:" || parsed.protocol === "https:") &&
      parsed.hostname.length > 0
    );
  } catch {
    return false;
  }
}

export const submitSubmissionParamsSchema = z.object({
  id: uuidSchema,
});

export const submitSubmissionBodySchema = z.object({
  stageId: uuidSchema.optional(),
  repositoryUrl: z
    .string()
    .trim()
    .min(1, "URL repositori wajib diisi.")
    .max(2048, "URL repositori maksimal 2048 karakter.")
    .refine(isValidHttpUrl, {
      message: "URL repositori harus menggunakan format HTTP/HTTPS yang valid.",
    }),
  summary: z
    .string()
    .trim()
    .min(1, "Ringkasan wajib diisi.")
    .max(1000, "Ringkasan maksimal 1000 karakter."),
});
