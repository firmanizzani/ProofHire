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
  return prisma.submission.findFirst({
    where: {
      applicationStage: {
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
  return prisma.$transaction(async (tx) => {
    const appStage = await tx.applicationStage.upsert({
      where: {
        applicationId_stageId: {
          applicationId: input.applicationId,
          stageId: input.stageId,
        },
      },
      update: {
        status: "MENUNGGU_PENILAIAN",
      },
      create: {
        applicationId: input.applicationId,
        stageId: input.stageId,
        status: "MENUNGGU_PENILAIAN",
      },
      select: { id: true },
    });

    const submission = await tx.submission.create({
      data: {
        applicationStageId: appStage.id,
        repositoryUrl: input.repositoryUrl,
        summary: input.summary,
        attemptNo: 1,
      },
      select: {
        id: true,
        repositoryUrl: true,
        summary: true,
        submittedAt: true,
      },
    });

    return {
      ...submission,
      applicationId: input.applicationId,
      stageId: input.stageId,
    };
  });
}
