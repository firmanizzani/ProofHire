import { z } from "zod";
import { uuidSchema } from "./common";

export const applyChallengeParamsSchema = z.object({
  id: uuidSchema,
});

export const applicationIdParamsSchema = z.object({
  id: uuidSchema,
});
