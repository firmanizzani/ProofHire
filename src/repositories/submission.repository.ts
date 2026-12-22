import "server-only";
import { prisma } from "@/lib/prisma";
import { AppError } from "@/types/api";

export async function findApplicationForSubmission(applicationId: string) {
  return prisma.application.findUnique({
    where: { id: applicationId },
    select: {
      id: true,
      candidateId: true,
      challengeId: true,
      overallStatus: true,
      activeStageId: true,
      applicationStages: {
        select: {
          id: true,
          stageId: true,
          status: true,
          submissions: {
            orderBy: { attemptNo: "desc" },
            take: 1,
            select: {
              attemptNo: true,
            },
          },
        },
      },
    },
  });
}

export async function createStageSubmission(input: {
  applicationId: string;
  applicationStageId: string;
  stageId: string;
  repositoryUrl: string;
  summary: string;
  attemptNo: number;
}) {
  return prisma.$transaction(async (tx) => {
    const locked = await tx.applicationStage.updateMany({
      where: {
        id: input.applicationStageId,
        status: "BELUM_KIRIM",
      },
      data: {
        status: "MENUNGGU_PENILAIAN",
      },
    });

    if (locked.count === 0) {
      throw new AppError(
        "ALREADY_SUBMITTED",
        "Karya untuk tahap ini sudah dikirim.",
        409
      );
    }

    const submission = await tx.submission.create({
      data: {
        applicationStageId: input.applicationStageId,
        repositoryUrl: input.repositoryUrl,
        summary: input.summary,
        attemptNo: input.attemptNo,
      },
      select: {
        id: true,
        repositoryUrl: true,
        summary: true,
        attemptNo: true,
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
