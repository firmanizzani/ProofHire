import { z } from "zod";
import { uuidSchema } from "./common";

export const assessSubmissionParamsSchema = z.object({
  id: uuidSchema,
});

export const assessSubmissionBodySchema = z.object({
  scores: z.array(
    z.object({
      criterionId: uuidSchema,
      score: z
        .number()
        .int("Nilai kriteria harus berupa bilangan bulat.")
        .min(1, "Nilai kriteria minimal 1.")
        .max(5, "Nilai kriteria maksimal 5."),
    })
  ),
});
