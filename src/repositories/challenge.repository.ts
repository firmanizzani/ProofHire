import "server-only";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import type {
  ChallengeStagePlan,
  StageState,
} from "@/services/challenge/challenge-rules";
import type {
  CreateChallengeInput,
  CreateStageInput,
} from "@/validations/challenge";

// Database berada di region jauh; beberapa query berurutan bisa melewati default 5 detik.
const UPDATE_TX_TIMEOUT_MS = 15_000;
// Offset sementara agar penukaran urutan tidak menabrak UNIQUE(challenge_id, stage_number).
const REORDER_OFFSET = 1_000;

const criterionSelect = {
  id: true,
  name: true,
  weight: true,
  minimumScore: true,
} satisfies Prisma.CriterionSelect;

const recruiterStageSelect = {
  id: true,
  stageNumber: true,
  name: true,
  instructions: true,
  passingThreshold: true,
  rubricLockedAt: true,
  // Tanpa urutan eksplisit, posisi kriteria bisa berubah setelah UPDATE.
  criteria: {
    orderBy: [{ weight: "desc" }, { name: "asc" }],
    select: criterionSelect,
  },
} satisfies Prisma.StageSelect;

function stageCreateData(stage: CreateStageInput) {
  return {
    stageNumber: stage.order,
    name: stage.name,
    instructions: stage.instructions,
    passingThreshold: stage.passingThreshold,
    criteria: { create: stage.criteria },
  };
}

export interface LockedChallenge {
  recruiterId: string;
  hasApplications: boolean;
  stages: StageState[];
}

export const challengeRepository = {
  create: (recruiterId: string, input: CreateChallengeInput) =>
    prisma.challenge.create({
      data: {
        recruiterId,
        title: input.title,
        position: input.position,
        description: input.description,
        stages: { create: input.stages.map(stageCreateData) },
      },
      include: {
        stages: {
          orderBy: { stageNumber: "asc" },
          select: recruiterStageSelect,
        },
      },
    }),

  /**
   * Memperbarui challenge dalam satu transaction. Baris challenge dan stages
   * dikunci lebih dulu, sehingga lamaran baru dan penguncian rubrik oleh proses
   * penilaian tidak bisa menyelip di antara pemeriksaan aturan dan penyimpanan.
   *
   * @returns false bila challenge tidak ditemukan.
   */
  updateWithLock: (
    challengeId: string,
    fields: { title?: string; position?: string; description?: string },
    buildPlan: (locked: LockedChallenge) => ChallengeStagePlan
  ) =>
    prisma.$transaction(
      async (tx) => {
        await tx.$queryRaw`SELECT "id" FROM "challenges" WHERE "id" = ${challengeId}::uuid FOR UPDATE`;
        await tx.$queryRaw`SELECT "id" FROM "stages" WHERE "challenge_id" = ${challengeId}::uuid ORDER BY "id" FOR UPDATE`;

        const challenge = await tx.challenge.findUnique({
          where: { id: challengeId },
          select: {
            recruiterId: true,
            applications: { take: 1, select: { id: true } },
            stages: {
              orderBy: { stageNumber: "asc" },
              select: recruiterStageSelect,
            },
          },
        });
        if (!challenge) return false;

        const plan = buildPlan({
          recruiterId: challenge.recruiterId,
          hasApplications: challenge.applications.length > 0,
          stages: challenge.stages.map(({ rubricLockedAt, ...stage }) => ({
            ...stage,
            passingThreshold: Number(stage.passingThreshold),
            rubricLocked: rubricLockedAt !== null,
          })),
        });

        if (plan.removeStageIds.length > 0) {
          await tx.criterion.deleteMany({
            where: { stageId: { in: plan.removeStageIds } },
          });
          await tx.stage.deleteMany({
            where: { id: { in: plan.removeStageIds } },
          });
        }

        if (plan.reorder.length > 0) {
          await tx.stage.updateMany({
            where: { challengeId },
            data: { stageNumber: { increment: REORDER_OFFSET } },
          });
          for (const { id, stageNumber } of plan.reorder) {
            await tx.stage.update({ where: { id }, data: { stageNumber } });
          }
        }

        for (const { id, data, criteria } of plan.updates) {
          await tx.stage.update({
            where: { id },
            data: {
              ...data,
              criteria: criteria && {
                deleteMany: { id: { in: criteria.removeIds } },
                update: criteria.update.map(({ id: criterionId, ...item }) => ({
                  where: { id: criterionId },
                  data: item,
                })),
                create: criteria.create,
              },
            },
          });
        }

        await tx.challenge.update({
          where: { id: challengeId },
          data: {
            ...fields,
            updatedAt: new Date(),
            stages: { create: plan.creates.map(stageCreateData) },
          },
        });

        return true;
      },
      { timeout: UPDATE_TX_TIMEOUT_MS }
    ),

  listForCandidate: (candidateId: string) =>
    prisma.challenge.findMany({
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        title: true,
        position: true,
        description: true,
        recruiter: { select: { name: true } },
        stages: {
          orderBy: { stageNumber: "asc" },
          select: { id: true, stageNumber: true },
        },
        applications: {
          where: { candidateId },
          take: 1,
          select: {
            id: true,
            overallStatus: true,
            activeStageId: true,
            applicationStages: { select: { stageId: true, status: true } },
          },
        },
      },
    }),

  listForRecruiter: (recruiterId: string) =>
    prisma.challenge.findMany({
      where: { recruiterId },
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        title: true,
        position: true,
        description: true,
        _count: { select: { stages: true } },
        applications: {
          select: {
            id: true,
            applicationStages: {
              select: {
                submissions: {
                  select: { id: true, assessment: { select: { id: true } } },
                },
              },
            },
          },
        },
      },
    }),

  findDetailForCandidate: (id: string, candidateId: string) =>
    prisma.challenge.findUnique({
      where: { id },
      select: {
        id: true,
        title: true,
        position: true,
        description: true,
        recruiter: { select: { name: true } },
        stages: {
          orderBy: { stageNumber: "asc" },
          // Tanpa rubrik, threshold, maupun minimum score.
          select: {
            id: true,
            stageNumber: true,
            name: true,
            instructions: true,
          },
        },
        applications: {
          where: { candidateId },
          take: 1,
          select: {
            id: true,
            appliedAt: true,
            overallStatus: true,
            activeStageId: true,
            applicationStages: {
              select: {
                stageId: true,
                status: true,
                submissions: {
                  orderBy: { attemptNo: "desc" },
                  take: 1,
                  select: {
                    id: true,
                    repositoryUrl: true,
                    summary: true,
                    submittedAt: true,
                  },
                },
              },
            },
          },
        },
      },
    }),

  findDetailForRecruiter: (id: string) =>
    prisma.challenge.findUnique({
      where: { id },
      select: {
        id: true,
        recruiterId: true,
        title: true,
        position: true,
        description: true,
        _count: { select: { applications: true } },
        stages: {
          orderBy: { stageNumber: "asc" },
          select: {
            ...recruiterStageSelect,
            applicationStages: {
              select: {
                applicationId: true,
                stageId: true,
                application: {
                  select: { candidate: { select: { id: true, name: true } } },
                },
                submissions: {
                  orderBy: { submittedAt: "desc" },
                  select: {
                    id: true,
                    repositoryUrl: true,
                    summary: true,
                    submittedAt: true,
                    assessment: {
                      select: {
                        id: true,
                        submissionId: true,
                        recruiterId: true,
                        finalScore: true,
                        assessedAt: true,
                        scores: {
                          select: {
                            criterionId: true,
                            score: true,
                            criterion: { select: { name: true, weight: true } },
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
    }),
};
