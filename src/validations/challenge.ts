import { z } from "zod";

export const createChallengeSchema = z
  .object({
    title: z.string().trim().min(3).max(150),
    position: z.string().trim().min(2).max(100),
    description: z.string().trim().min(10),
    instructions: z.string().trim().min(10),
    criteria: z
      .array(
        z.object({
          name: z.string().trim().min(1).max(150),
          weight: z.number().int().min(1).max(100),
        }),
      )
      .min(1),
  })
  .refine((d) => d.criteria.reduce((s, c) => s + c.weight, 0) === 100, {
    message: "Total bobot seluruh kriteria harus tepat 100%.",
    path: ["criteria"],
  });

export const uuidSchema = z.string().uuid("ID tidak valid.");
export type CreateChallengeInput = z.infer<typeof createChallengeSchema>;
