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

const submissionRecruiterIncludeSelect = {
  id: true,
  attemptNo: true,
  repositoryUrl: true,
  summary: true,
  submittedAt: true,
  assessment: {
    select: {
      id: true,
      submissionId: true,
      recruiterId: true,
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
              name: true,
              weight: true,
              minimumScore: true,
            },
          },
        },
      },
    },
  },
  aiSummary: {
    select: {
      techStack: true,
      claimedFeatures: true,
      verificationItems: true,
      generatedAt: true,
    },
  },
} as const;

export async function findChallengeSubmissions(challengeId: string) {
  return prisma.challenge.findUnique({
    where: { id: challengeId },
    select: {
      id: true,
      recruiterId: true,
      title: true,
      position: true,
      stages: {
        orderBy: { stageNumber: "asc" },
        select: {
          id: true,
          stageNumber: true,
          name: true,
          passingThreshold: true,
          rubricLockedAt: true,
          applicationStages: {
            select: {
              applicationId: true,
              stageId: true,
              status: true,
              outcome: true,
              application: {
                select: {
                  overallStatus: true,
                  candidate: {
                    select: {
                      id: true,
                      name: true,
                      email: true,
                    },
                  },
                },
              },
              submissions: {
                orderBy: { submittedAt: "desc" },
                select: submissionRecruiterIncludeSelect,
              },
            },
          },
        },
      },
    },
  });
}

export async function findSubmissionDetailById(submissionId: string) {
  return prisma.submission.findUnique({
    where: { id: submissionId },
    select: {
      ...submissionRecruiterIncludeSelect,
      applicationStage: {
        select: {
          id: true,
          applicationId: true,
          stageId: true,
          status: true,
          outcome: true,
          application: {
            select: {
              id: true,
              overallStatus: true,
              activeStageId: true,
              appliedAt: true,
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
                  title: true,
                  position: true,
                  recruiterId: true,
                },
              },
            },
          },
          stage: {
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
    },
  });
}
