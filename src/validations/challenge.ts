import { z } from "zod";
import { uuidSchema } from "./common";

const titleSchema = z.string().trim().min(1).max(150);
const positionSchema = z.string().trim().min(1).max(100);
const descriptionSchema = z.string().trim().min(1).max(5000);

const stageNameSchema = z.string().trim().min(1).max(150);
const instructionsSchema = z.string().trim().min(1).max(10000);
const orderSchema = z.number().int().min(1).max(100);

// Kolom database DECIMAL(5,2): tolak presisi berlebih agar tidak dibulatkan diam-diam.
const passingThresholdSchema = z
  .number()
  .min(0)
  .max(100)
  .refine((value) => Number(value.toFixed(2)) === value, {
    message: "Passing threshold maksimal dua angka desimal.",
  });

const criterionSchema = z.object({
  name: z.string().trim().min(1).max(150),
  weight: z.number().int().min(1).max(100),
  minimumScore: z.number().int().min(1).max(5),
});

const MIN_CRITERIA_MESSAGE = "Minimal harus ada 2 kriteria penilaian per tahap.";
const MIN_STAGES_MESSAGE = "Minimal harus ada 1 tahap.";

const createStageSchema = z.object({
  name: stageNameSchema,
  order: orderSchema,
  instructions: instructionsSchema,
  passingThreshold: passingThresholdSchema,
  criteria: z.array(criterionSchema).min(2, MIN_CRITERIA_MESSAGE).max(50),
});

export const createChallengeSchema = z.object({
  title: titleSchema,
  position: positionSchema,
  description: descriptionSchema,
  stages: z.array(createStageSchema).min(1, MIN_STAGES_MESSAGE).max(20),
});

/** Tahap yang sudah ada: hanya field yang dikirim yang diubah. */
const existingStagePatchSchema = z.strictObject({
  id: uuidSchema,
  name: stageNameSchema.optional(),
  order: orderSchema.optional(),
  instructions: instructionsSchema.optional(),
  passingThreshold: passingThresholdSchema.optional(),
  // Daftar lengkap: kriteria tanpa id dibuat, yang tidak disertakan dihapus.
  criteria: z
    .array(criterionSchema.extend({ id: uuidSchema.optional() }))
    .min(2, MIN_CRITERIA_MESSAGE)
    .max(50)
    .optional(),
});

/** Tahap baru (tanpa id) harus lengkap. */
const newStagePatchSchema = createStageSchema.strict();

export const updateChallengeSchema = z
  .strictObject({
    title: titleSchema.optional(),
    position: positionSchema.optional(),
    description: descriptionSchema.optional(),
    stages: z
      .array(z.union([existingStagePatchSchema, newStagePatchSchema]))
      .min(1)
      .max(20)
      .optional(),
    removeStageIds: z.array(uuidSchema).min(1).max(20).optional(),
  })
  .refine((body) => Object.values(body).some((value) => value !== undefined), {
    message: "Kirim minimal satu perubahan.",
  });

export type CreateChallengeInput = z.infer<typeof createChallengeSchema>;
export type CreateStageInput = CreateChallengeInput["stages"][number];
export type UpdateChallengeInput = z.infer<typeof updateChallengeSchema>;
