import "server-only";
import { prisma } from "@/lib/prisma";
import type { AiSummaryContent } from "@/validations/ai-summary";

const summarySelect = {
  techStack: true,
  claimedFeatures: true,
  verificationItems: true,
  generatedAt: true,
} as const;

export function findSubmissionForSummary(submissionId: string) {
  return prisma.submission.findUnique({
    where: { id: submissionId },
    select: {
      id: true,
      repositoryUrl: true,
      summary: true,
      aiSummary: { select: summarySelect },
      applicationStage: {
        select: {
          application: {
            select: { challenge: { select: { recruiterId: true } } },
          },
        },
      },
    },
  });
}

export function saveAiSummary(submissionId: string, content: AiSummaryContent) {
  const data = { ...content, generatedAt: new Date() };
  return prisma.aISummary.upsert({
    where: { submissionId },
    create: { submissionId, ...data },
    update: data,
    select: summarySelect,
  });
}
