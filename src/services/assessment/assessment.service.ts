import "server-only";
import { ApplicationStatus, AuditAction, Prisma } from "@prisma/client";
import { executeAssessmentWithLock } from "@/repositories/assessment.repository";
import { calculateWeightedAssessment } from "@/services/assessment/scoring";
import { evaluateDecision } from "@/services/decision.service";
import {
  AppError,
  AssessSubmissionInput,
  AssessSubmissionResponseData,
  AuthUser,
} from "@/types/api";

export async function assessSubmission(
  user: AuthUser,
  submissionId: string,
  input: AssessSubmissionInput
): Promise<AssessSubmissionResponseData> {
  if (user.role !== "RECRUITER") {
    throw new AppError(
      "FORBIDDEN",
      "Hanya recruiter yang dapat menilai karya.",
      403
    );
  }

  try {
    const { assessment, result } = await executeAssessmentWithLock(
      submissionId,
      (submission) => {
        const appStage = submission.applicationStage;
        const application = appStage.application;
        const stage = appStage.stage;

        if (application.challenge.recruiterId !== user.id) {
          throw new AppError(
            "FORBIDDEN",
            "Anda tidak memiliki akses untuk menilai kiriman pada tantangan ini.",
            403
          );
        }

        if (submission.assessment) {
          throw new AppError(
            "ALREADY_ASSESSED",
            "Kiriman karya ini sudah dinilai.",
            409
          );
        }

        if (
          application.overallStatus !== "BERJALAN" ||
          application.activeStageId !== stage.id ||
          appStage.status !== "MENUNGGU_PENILAIAN"
        ) {
          throw new AppError(
            "INVALID_APPLICATION_STATUS",
            "Status tahap atau lamaran tidak valid untuk penilaian.",
            409
          );
        }

        const calculated = calculateWeightedAssessment(
          stage.criteria,
          input.scores
        );
        const passingThreshold = Number(stage.passingThreshold);
        const scoreMap = new Map(
          calculated.scores.map((item) => [item.criterionId, item.score])
        );

        const evaluation = evaluateDecision(
          calculated.finalScore,
          passingThreshold,
          stage.criteria.map((criterion) => ({
            score: scoreMap.get(criterion.id)!,
            weight: criterion.weight,
            minimumScore: criterion.minimumScore,
          }))
        );

        const failedMinimumCriteria = stage.criteria
          .filter(
            (criterion) => scoreMap.get(criterion.id)! < criterion.minimumScore
          )
          .map((criterion) => criterion.name);

        const nextStage = application.challenge.stages.find(
          (s) => s.stageNumber > stage.stageNumber
        );

        let decision: "LULUS" | "GUGUR" = "LULUS";
        let nextOverallStatus: ApplicationStatus = "BERJALAN";
        let nextActiveStageId: string | null = null;
        let nextStageId: string | null = null;
        let nextStageStatus: "BELUM_KIRIM" | null = null;
        let auditAction: AuditAction = "STAGE_ADVANCED";
        let auditToStageId: string | null = null;
        let reason: string;

        if (!evaluation.passed) {
          decision = "GUGUR";
          nextOverallStatus = "GUGUR";
          nextActiveStageId = stage.id;
          auditAction = "APPLICATION_FAILED";
          auditToStageId = stage.id;

          if (!evaluation.meetsMinimum) {
            reason = `Minimum score ${failedMinimumCriteria.join(", ")} tidak terpenuhi.`;
          } else {
            reason = "Total skor di bawah passing threshold.";
          }
        } else if (nextStage) {
          decision = "LULUS";
          nextOverallStatus = "BERJALAN";
          nextActiveStageId = nextStage.id;
          nextStageId = nextStage.id;
          nextStageStatus = "BELUM_KIRIM";
          auditAction = "STAGE_ADVANCED";
          auditToStageId = nextStage.id;
          reason = "Syarat lulus terpenuhi.";
        } else {
          decision = "LULUS";
          nextOverallStatus = "DITERIMA";
          nextActiveStageId = null;
          auditAction = "APPLICATION_ACCEPTED";
          auditToStageId = null;
          reason = "Lulus seluruh tahapan seleksi.";
        }

        return {
          plan: {
            applicationId: application.id,
            applicationStageId: appStage.id,
            stageId: stage.id,
            recruiterId: user.id,
            finalScore: calculated.finalScore,
            decision,
            reason,
            nextStageId,
            nextOverallStatus,
            nextActiveStageId,
            auditAction,
            auditToStageId,
            scores: calculated.scores.map((item) => ({
              criterionId: item.criterionId,
              score: item.score,
            })),
          },
          result: {
            passingThreshold,
            nextOverallStatus,
            nextStageId,
            nextStageStatus,
            scores: calculated.scores,
          },
        };
      }
    );

    const finalScore = Number(assessment.finalScore);
    return {
      id: assessment.id,
      assessmentId: assessment.id,
      submissionId: assessment.submissionId,
      recruiterId: assessment.recruiterId,
      totalScore: finalScore,
      finalScore,
      passingThreshold: result.passingThreshold,
      decision: assessment.decision,
      reason: assessment.reason,
      overallStatus: result.nextOverallStatus,
      assessedStageStatus: "DINILAI",
      nextStageId: result.nextStageId,
      nextStageStatus: result.nextStageStatus,
      scores: result.scores,
      assessedAt: assessment.assessedAt.toISOString(),
    };
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      throw new AppError(
        "ALREADY_ASSESSED",
        "Kiriman karya ini sudah dinilai.",
        409
      );
    }
    throw error;
  }
}
