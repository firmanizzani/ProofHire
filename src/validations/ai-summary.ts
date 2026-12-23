import { z } from "zod";
import { uuidSchema } from "./common";

export const aiSummaryParamsSchema = z.object({ id: uuidSchema });

export const generateAiSummaryBodySchema = z.object({
  regenerate: z.boolean().default(false),
});

const summaryItems = (max: number) =>
  z.array(z.string().trim().min(1).max(300)).max(max);

/** Bentuk keluaran Gemini yang boleh disimpan. */
export const aiSummaryContentSchema = z.object({
  techStack: summaryItems(20),
  claimedFeatures: summaryItems(10),
  verificationItems: summaryItems(10),
});

export type AiSummaryContent = z.infer<typeof aiSummaryContentSchema>;
