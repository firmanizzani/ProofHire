import { z } from "zod";

export const createChallengeSchema = z.object({
  title: z.string().trim().min(1).max(150),
  position: z.string().trim().min(1).max(100),
  description: z.string().trim().min(1).max(5000),
  instructions: z.string().trim().min(1).max(10000),
  criteria: z
    .array(
      z.object({
        name: z.string().trim().min(1).max(150),
        weight: z.number().int().min(1).max(100),
      }),
    )
    .min(2, "Minimal harus ada 2 kriteria penilaian."),
});

export const uuidSchema = z.string().uuid("ID tidak valid.");
export type CreateChallengeInput = z.infer<typeof createChallengeSchema>;
