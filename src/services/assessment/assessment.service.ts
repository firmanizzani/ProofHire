import "server-only";
import { Prisma } from "@prisma/client";
import {
  createAssessmentWithScores,
  findSubmissionForAssessment,
} from "@/repositories/assessment.repository";
import {
  AppError,
  AssessSubmissionInput,
  AssessSubmissionResponseData,
  AuthUser,
} from "@/types/api";
import { calculateWeightedAssessment } from "./scoring";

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

  const submission = await findSubmissionForAssessment(submissionId);
  if (!submission) {
    throw new AppError(
      "SUBMISSION_NOT_FOUND",
      "Kiriman karya tidak ditemukan.",
      404
    );
  }

  if (submission.applicationStage.stage.challenge.recruiterId !== user.id) {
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

  const stage = submission.applicationStage.stage;
  const calculated = calculateWeightedAssessment(stage.criteria, input.scores);
  const passed = calculated.finalScore >= Number(stage.passingThreshold);

  try {
    const assessment = await createAssessmentWithScores({
      submissionId: submission.id,
      recruiterId: user.id,
      finalScore: calculated.finalScore,
      decision: passed ? "LULUS" : "GUGUR",
      reason: passed
        ? "Memenuhi syarat kelulusan tahap."
        : "Belum memenuhi syarat kelulusan tahap.",
      scores: calculated.scores.map((item) => ({
        criterionId: item.criterionId,
        score: item.score,
      })),
    });

    return {
      id: assessment.id,
      submissionId: assessment.submissionId,
      recruiterId: assessment.recruiterId,
      finalScore: Number(assessment.finalScore),
      scores: calculated.scores,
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
