import "server-only";
import { prisma } from "@/lib/prisma";
import { AppError } from "@/types/api";
import { createAuditLog } from "./audit.repository";

export async function findChallengeWithStages(challengeId: string) {
  return prisma.challenge.findUnique({
    where: { id: challengeId },
    select: {
      id: true,
      recruiterId: true,
      stages: {
        orderBy: { stageNumber: "asc" },
        select: {
          id: true,
          stageNumber: true,
        },
      },
    },
  });
}

export async function findApplicationByCandidateAndChallenge(
  candidateId: string,
  challengeId: string
) {
  return prisma.application.findUnique({
    where: {
      candidateId_challengeId: {
        candidateId,
        challengeId,
      },
    },
    select: {
      id: true,
    },
  });
}

export async function createMultiStageApplicationWithAudit(input: {
  candidateId: string;
  challengeId: string;
  stageIds: string[];
  firstStageId: string;
}) {
  return prisma.$transaction(async (tx) => {
    const application = await tx.application.create({
      data: {
        candidateId: input.candidateId,
        challengeId: input.challengeId,
        activeStageId: input.firstStageId,
        overallStatus: "BERJALAN",
        applicationStages: {
          create: input.stageIds.map((stageId) => ({
            stageId,
            status: "BELUM_KIRIM",
            outcome: null,
          })),
        },
      },
      select: {
        id: true,
        challengeId: true,
        candidateId: true,
        overallStatus: true,
        activeStageId: true,
        appliedAt: true,
      },
    });

    await createAuditLog(tx, {
      applicationId: application.id,
      actorId: input.candidateId,
      actorType: "SYSTEM",
      action: "APPLICATION_CREATED",
      beforeStatus: null,
      afterStatus: "BERJALAN",
      fromStageId: null,
      toStageId: input.firstStageId,
      reason: "Kandidat melamar pada tantangan.",
    });

    return application;
  });
}

export async function findApplicationsByCandidate(candidateId: string) {
  return prisma.application.findMany({
    where: { candidateId },
    orderBy: { appliedAt: "desc" },
    select: {
      id: true,
      challengeId: true,
      activeStageId: true,
      overallStatus: true,
      appliedAt: true,
      updatedAt: true,
      challenge: {
        select: {
          id: true,
          title: true,
          position: true,
          recruiter: {
            select: { name: true },
          },
          stages: {
            orderBy: { stageNumber: "asc" },
            select: {
              id: true,
              stageNumber: true,
              name: true,
            },
          },
        },
      },
      applicationStages: {
        select: {
          stageId: true,
          status: true,
          outcome: true,
        },
      },
    },
  });
}

export async function findApplicationDetailById(applicationId: string) {
  return prisma.application.findUnique({
    where: { id: applicationId },
    select: {
      id: true,
      candidateId: true,
      challengeId: true,
      activeStageId: true,
      overallStatus: true,
      appliedAt: true,
      updatedAt: true,
      candidate: {
        select: {
          id: true,
          name: true,
          email: true,
        },
      },
      challenge: {
        select: {
          id: true,
          recruiterId: true,
          title: true,
          position: true,
          description: true,
          recruiter: {
            select: { name: true },
          },
          stages: {
            orderBy: { stageNumber: "asc" },
            select: {
              id: true,
              stageNumber: true,
              name: true,
              instructions: true,
              passingThreshold: true,
              rubricLockedAt: true,
              criteria: {
                select: {
                  id: true,
                  name: true,
                  weight: true,
                  minimumScore: true,
                },
              },
            },
          },
        },
      },
      applicationStages: {
        select: {
          id: true,
          stageId: true,
          status: true,
          outcome: true,
          submissions: {
            orderBy: { attemptNo: "desc" },
            select: {
              id: true,
              repositoryUrl: true,
              summary: true,
              attemptNo: true,
              submittedAt: true,
              assessment: {
                select: {
                  id: true,
                  finalScore: true,
                  decision: true,
                  reason: true,
                  assessedAt: true,
                  scores: {
                    select: {
                      criterionId: true,
                      score: true,
                      criterion: {
                        select: {
                          id: true,
                          name: true,
                          weight: true,
                        },
                      },
                    },
                  },
                },
              },
            },
          },
        },
      },
    },
  });
}

export async function reactivateApplicationWithAudit(input: {
  applicationId: string;
  stageId: string;
  recruiterId: string;
  reason: string;
}) {
  return prisma.$transaction(async (tx) => {
    const updated = await tx.application.updateMany({
      where: {
        id: input.applicationId,
        overallStatus: "GUGUR",
      },
      data: {
        overallStatus: "BERJALAN",
        activeStageId: input.stageId,
      },
    });

    if (updated.count === 0) {
      throw new AppError(
        "INVALID_APPLICATION_STATUS",
        "Hanya lamaran berstatus GUGUR yang dapat direaktivasi.",
        409
      );
    }

    await tx.applicationStage.update({
      where: {
        applicationId_stageId: {
          applicationId: input.applicationId,
          stageId: input.stageId,
        },
      },
      data: {
        status: "BELUM_KIRIM",
        outcome: null,
      },
    });

    await createAuditLog(tx, {
      applicationId: input.applicationId,
      actorId: input.recruiterId,
      actorType: "RECRUITER",
      action: "APPLICATION_REACTIVATED",
      beforeStatus: "GUGUR",
      afterStatus: "BERJALAN",
      fromStageId: input.stageId,
      toStageId: input.stageId,
      reason: input.reason,
    });

    return {
      applicationId: input.applicationId,
      overallStatus: "BERJALAN" as const,
      activeStageId: input.stageId,
      stageStatus: "BELUM_KIRIM" as const,
    };
  });
}
