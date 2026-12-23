import "server-only";
import {
  ApplicationStatus,
  AuditAction,
  Prisma,
  StageDecision,
} from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { AppError } from "@/types/api";
import { createAuditLog } from "./audit.repository";

const ASSESSMENT_TX_TIMEOUT_MS = 15_000;
const ASSESSMENT_TX_MAX_WAIT_MS = 10_000;

const submissionAssessmentSelect = {
  id: true,
  attemptNo: true,
  assessment: {
    select: {
      id: true,
    },
  },
  applicationStage: {
    select: {
      id: true,
      applicationId: true,
      stageId: true,
      status: true,
      application: {
        select: {
          id: true,
          overallStatus: true,
          activeStageId: true,
          challengeId: true,
          challenge: {
            select: {
              recruiterId: true,
              stages: {
                orderBy: { stageNumber: "asc" as const },
                select: {
                  id: true,
                  stageNumber: true,
                },
              },
            },
          },
        },
      },
      stage: {
        select: {
          id: true,
          stageNumber: true,
          name: true,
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
} as const;

export type LockedSubmissionForAssessment = NonNullable<
  Awaited<ReturnType<typeof fetchSubmissionWithTx>>
>;

async function fetchSubmissionWithTx(
  tx: Prisma.TransactionClient,
  submissionId: string
) {
  return tx.submission.findUnique({
    where: { id: submissionId },
    select: submissionAssessmentSelect,
  });
}

export interface AssessmentTransitionPlan {
  applicationId: string;
  applicationStageId: string;
  stageId: string;
  recruiterId: string;
  finalScore: number;
  decision: StageDecision;
  reason: string;
  nextStageId: string | null;
  nextOverallStatus: ApplicationStatus;
  nextActiveStageId: string | null;
  auditAction: AuditAction;
  auditToStageId: string | null;
  scores: Array<{ criterionId: string; score: number }>;
}

/**
 * Mengunci baris stage tantangan (`ORDER BY "id" FOR UPDATE`) dan baris
 * application lebih dulu agar perubahan rubrik via `PATCH /api/challenges/[id]`
 * maupun penilaian ganda tidak terjadi di tengah perhitungan skor dan keputusan.
 */
export async function executeAssessmentWithLock<TResult>(
  submissionId: string,
  buildPlan: (lockedSubmission: LockedSubmissionForAssessment) => {
    plan: AssessmentTransitionPlan;
    result: TResult;
  }
) {
  return prisma.$transaction(
    async (tx) => {
      const subRef = await tx.submission.findUnique({
        where: { id: submissionId },
        select: {
          id: true,
          applicationStage: {
            select: {
              applicationId: true,
              application: {
                select: {
                  challengeId: true,
                },
              },
            },
          },
        },
      });

      if (!subRef) {
        throw new AppError(
          "SUBMISSION_NOT_FOUND",
          "Kiriman karya tidak ditemukan.",
          404
        );
      }

      const { applicationId, application } = subRef.applicationStage;

      // Urutan kunci stages (ORDER BY id) -> applications mencegah deadlock terhadap challenge update
      await tx.$queryRaw`SELECT "id" FROM "stages" WHERE "challenge_id" = ${application.challengeId}::uuid ORDER BY "id" FOR UPDATE`;
      await tx.$queryRaw`SELECT "id" FROM "applications" WHERE "id" = ${applicationId}::uuid FOR UPDATE`;

      const lockedSubmission = await fetchSubmissionWithTx(tx, submissionId);
      if (!lockedSubmission) {
        throw new AppError(
          "SUBMISSION_NOT_FOUND",
          "Kiriman karya tidak ditemukan.",
          404
        );
      }

      const { plan, result } = buildPlan(lockedSubmission);

      const stageClaim = await tx.applicationStage.updateMany({
        where: {
          id: plan.applicationStageId,
          status: "MENUNGGU_PENILAIAN",
          application: {
            overallStatus: "BERJALAN",
            activeStageId: plan.stageId,
          },
        },
        data: {
          status: "DINILAI",
          outcome: plan.decision,
        },
      });

      if (stageClaim.count === 0) {
        throw new AppError(
          "INVALID_APPLICATION_STATUS",
          "Status tahap atau lamaran tidak valid untuk penilaian.",
          409
        );
      }

      const assessment = await tx.assessment.create({
        data: {
          submissionId,
          recruiterId: plan.recruiterId,
          finalScore: new Prisma.Decimal(plan.finalScore.toFixed(1)),
          decision: plan.decision,
          reason: plan.reason,
          scores: {
            create: plan.scores.map((item) => ({
              criterionId: item.criterionId,
              score: item.score,
            })),
          },
        },
        select: {
          id: true,
          submissionId: true,
          recruiterId: true,
          finalScore: true,
          decision: true,
          reason: true,
          assessedAt: true,
        },
      });

      await tx.stage.updateMany({
        where: {
          id: plan.stageId,
          rubricLockedAt: null,
        },
        data: {
          rubricLockedAt: new Date(),
        },
      });

      if (plan.nextStageId) {
        await tx.applicationStage.upsert({
          where: {
            applicationId_stageId: {
              applicationId: plan.applicationId,
              stageId: plan.nextStageId,
            },
          },
          update: {
            status: "BELUM_KIRIM",
            outcome: null,
          },
          create: {
            applicationId: plan.applicationId,
            stageId: plan.nextStageId,
            status: "BELUM_KIRIM",
            outcome: null,
          },
        });
      }

      await tx.application.update({
        where: { id: plan.applicationId },
        data: {
          overallStatus: plan.nextOverallStatus,
          activeStageId: plan.nextActiveStageId,
        },
      });

      await createAuditLog(tx, {
        applicationId: plan.applicationId,
        actorId: plan.recruiterId,
        actorType: "SYSTEM",
        action: plan.auditAction,
        beforeStatus: "BERJALAN",
        afterStatus: plan.nextOverallStatus,
        fromStageId: plan.stageId,
        toStageId: plan.auditToStageId,
        reason: plan.reason,
      });

      return { assessment, result };
    },
    {
      timeout: ASSESSMENT_TX_TIMEOUT_MS,
      maxWait: ASSESSMENT_TX_MAX_WAIT_MS,
    }
  );
}
