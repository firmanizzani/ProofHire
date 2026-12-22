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

export async function findSubmissionForAssessment(submissionId: string) {
  return prisma.submission.findUnique({
    where: { id: submissionId },
    select: {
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
                    orderBy: { stageNumber: "asc" },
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
    },
  });
}

export async function saveAssessmentAndTransition(input: {
  submissionId: string;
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
}) {
  return prisma.$transaction(async (tx) => {
    // Re-check stage & application state atomically inside transaction
    const stageClaim = await tx.applicationStage.updateMany({
      where: {
        id: input.applicationStageId,
        status: "MENUNGGU_PENILAIAN",
        application: {
          overallStatus: "BERJALAN",
          activeStageId: input.stageId,
        },
      },
      data: {
        status: "DINILAI",
        outcome: input.decision,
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
        submissionId: input.submissionId,
        recruiterId: input.recruiterId,
        finalScore: new Prisma.Decimal(input.finalScore.toFixed(1)),
        decision: input.decision,
        reason: input.reason,
        scores: {
          create: input.scores.map((item) => ({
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

    // Lock rubric on first saved assessment for this stage
    await tx.stage.updateMany({
      where: {
        id: input.stageId,
        rubricLockedAt: null,
      },
      data: {
        rubricLockedAt: new Date(),
      },
    });

    // Ensure next applicationStage row exists when advancing
    if (input.nextStageId) {
      await tx.applicationStage.upsert({
        where: {
          applicationId_stageId: {
            applicationId: input.applicationId,
            stageId: input.nextStageId,
          },
        },
        update: {
          status: "BELUM_KIRIM",
          outcome: null,
        },
        create: {
          applicationId: input.applicationId,
          stageId: input.nextStageId,
          status: "BELUM_KIRIM",
          outcome: null,
        },
      });
    }

    await tx.application.update({
      where: { id: input.applicationId },
      data: {
        overallStatus: input.nextOverallStatus,
        activeStageId: input.nextActiveStageId,
      },
    });

    await createAuditLog(tx, {
      applicationId: input.applicationId,
      actorId: input.recruiterId,
      actorType: "SYSTEM",
      action: input.auditAction,
      beforeStatus: "BERJALAN",
      afterStatus: input.nextOverallStatus,
      fromStageId: input.stageId,
      toStageId: input.auditToStageId,
      reason: input.reason,
    });

    return assessment;
  });
}
