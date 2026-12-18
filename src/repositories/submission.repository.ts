import "server-only";
import { prisma } from "@/lib/prisma";

export async function findApplicationWithFirstStage(applicationId: string) {
  return prisma.application.findUnique({
    where: { id: applicationId },
    select: {
      id: true,
      candidateId: true,
      challengeId: true,
      challenge: {
        select: {
          stages: {
            where: { stageNumber: 1 },
            take: 1,
            select: {
              id: true,
              stageNumber: true,
            },
          },
        },
      },
    },
  });
}

export async function findSubmissionByApplicationAndStage(
  applicationId: string,
  stageId: string
) {
  return prisma.submission.findUnique({
    where: {
      applicationId_stageId: {
        applicationId,
        stageId,
      },
    },
    select: {
      id: true,
    },
  });
}

export async function createSubmission(input: {
  applicationId: string;
  stageId: string;
  repositoryUrl: string;
  summary: string;
}) {
  return prisma.submission.create({
    data: input,
    select: {
      id: true,
      applicationId: true,
      stageId: true,
      repositoryUrl: true,
      summary: true,
      submittedAt: true,
    },
  });
}
