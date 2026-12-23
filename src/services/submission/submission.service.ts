import "server-only";
import { Prisma } from "@prisma/client";
import {
  createStageSubmission,
  findApplicationForSubmission,
  findChallengeSubmissions,
  findSubmissionDetailById,
} from "@/repositories/submission.repository";
import {
  AppError,
  AuthUser,
  SubmitWorkInput,
  SubmitWorkResponseData,
} from "@/types/api";

export async function submitWork(
  user: AuthUser,
  applicationId: string,
  input: SubmitWorkInput
): Promise<SubmitWorkResponseData> {
  if (user.role !== "CANDIDATE") {
    throw new AppError(
      "FORBIDDEN",
      "Hanya kandidat yang dapat mengirim karya.",
      403
    );
  }

  const application = await findApplicationForSubmission(applicationId);
  if (!application) {
    throw new AppError(
      "APPLICATION_NOT_FOUND",
      "Lamaran tidak ditemukan.",
      404
    );
  }

  if (application.candidateId !== user.id) {
    throw new AppError(
      "FORBIDDEN",
      "Anda tidak memiliki akses ke lamaran ini.",
      403
    );
  }

  if (application.overallStatus !== "BERJALAN" || !application.activeStageId) {
    throw new AppError(
      "INVALID_APPLICATION_STATUS",
      "Lamaran tidak dalam status BERJALAN.",
      409
    );
  }

  if (input.stageId && input.stageId !== application.activeStageId) {
    throw new AppError(
      "STAGE_NOT_ACTIVE",
      "Pengiriman karya hanya diizinkan pada tahap aktif saat ini.",
      409
    );
  }

  const activeAppStage = application.applicationStages.find(
    (s) => s.stageId === application.activeStageId
  );
  if (!activeAppStage) {
    throw new AppError(
      "STAGE_NOT_FOUND",
      "Tahap aktif lamaran tidak ditemukan.",
      404
    );
  }

  if (activeAppStage.status !== "BELUM_KIRIM") {
    throw new AppError(
      "ALREADY_SUBMITTED",
      "Karya untuk tahap ini sudah dikirim.",
      409
    );
  }

  const latestAttempt = activeAppStage.submissions[0]?.attemptNo ?? 0;
  const nextAttemptNo = latestAttempt + 1;

  try {
    const submission = await createStageSubmission({
      applicationId: application.id,
      applicationStageId: activeAppStage.id,
      stageId: activeAppStage.stageId,
      repositoryUrl: input.repositoryUrl,
      summary: input.summary,
      attemptNo: nextAttemptNo,
    });

    return {
      id: submission.id,
      submissionId: submission.id,
      applicationId: submission.applicationId,
      stageId: submission.stageId,
      attemptNo: submission.attemptNo,
      repositoryUrl: submission.repositoryUrl,
      summary: submission.summary,
      submittedAt: submission.submittedAt.toISOString(),
      stageStatus: "MENUNGGU_PENILAIAN",
      status: "SUBMITTED",
    };
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      throw new AppError(
        "ALREADY_SUBMITTED",
        "Karya untuk tahap ini sudah dikirim.",
        409
      );
    }
    throw error;
  }
}

interface RawAssessmentRecord {
  id: string;
  submissionId: string;
  recruiterId: string;
  finalScore: Prisma.Decimal;
  decision: string;
  reason: string;
  assessedAt: Date;
  scores: Array<{
    criterionId: string;
    score: number;
    criterion: {
      name: string;
      weight: number;
      minimumScore: number;
    };
  }>;
}

interface RawAiSummaryRecord {
  techStack: Prisma.JsonValue;
  claimedFeatures: Prisma.JsonValue;
  verificationItems: Prisma.JsonValue;
  generatedAt: Date;
}

function toStringArray(value: Prisma.JsonValue): string[] {
  if (!Array.isArray(value)) return [];
  return value.filter((item): item is string => typeof item === "string");
}

function presentAssessment(assessment: RawAssessmentRecord | null) {
  if (!assessment) return null;

  return {
    id: assessment.id,
    submissionId: assessment.submissionId,
    recruiterId: assessment.recruiterId,
    finalScore: Number(assessment.finalScore),
    decision: assessment.decision,
    reason: assessment.reason,
    scores: assessment.scores.map((sc) => ({
      criterionId: sc.criterionId,
      score: sc.score,
      criterionName: sc.criterion.name,
      weight: sc.criterion.weight,
      minimumScore: sc.criterion.minimumScore,
      weightedScore: Number(((sc.score / 5) * sc.criterion.weight).toFixed(1)),
    })),
    assessedAt: assessment.assessedAt.toISOString(),
  };
}

function presentAiSummary(aiSummary: RawAiSummaryRecord | null) {
  if (!aiSummary) return null;

  return {
    techStack: toStringArray(aiSummary.techStack),
    claimedFeatures: toStringArray(aiSummary.claimedFeatures),
    verificationItems: toStringArray(aiSummary.verificationItems),
    generatedAt: aiSummary.generatedAt.toISOString(),
  };
}

export async function listChallengeSubmissions(
  user: AuthUser,
  challengeId: string,
  stageId?: string
) {
  if (user.role !== "RECRUITER") {
    throw new AppError(
      "FORBIDDEN",
      "Hanya recruiter yang dapat melihat daftar kiriman karya tantangan.",
      403
    );
  }

  const challenge = await findChallengeSubmissions(challengeId);
  if (!challenge) {
    throw new AppError("CHALLENGE_NOT_FOUND", "Tantangan tidak ditemukan.", 404);
  }

  if (challenge.recruiterId !== user.id) {
    throw new AppError(
      "FORBIDDEN",
      "Anda tidak memiliki akses ke kiriman karya tantangan ini.",
      403
    );
  }

  if (stageId && !challenge.stages.some((stage) => stage.id === stageId)) {
    throw new AppError(
      "STAGE_NOT_FOUND",
      "Tahap tidak ditemukan pada tantangan ini.",
      404
    );
  }

  const stages = stageId
    ? challenge.stages.filter((stage) => stage.id === stageId)
    : challenge.stages;

  return {
    challengeId: challenge.id,
    title: challenge.title,
    position: challenge.position,
    stages: stages.map((stage) => ({
      id: stage.id,
      stageNumber: stage.stageNumber,
      name: stage.name,
      passingThreshold: Number(stage.passingThreshold),
      rubricLocked: stage.rubricLockedAt !== null,
      submissions: stage.applicationStages.flatMap((appStage) =>
        appStage.submissions.map((sub) => ({
          id: sub.id,
          applicationId: appStage.applicationId,
          stageId: appStage.stageId,
          attemptNo: sub.attemptNo,
          repositoryUrl: sub.repositoryUrl,
          summary: sub.summary,
          submittedAt: sub.submittedAt.toISOString(),
          stageStatus: appStage.status,
          stageOutcome: appStage.outcome,
          overallStatus: appStage.application.overallStatus,
          candidate: appStage.application.candidate,
          assessmentStatus: sub.assessment ? "ASSESSED" : "PENDING",
          assessment: presentAssessment(sub.assessment),
          aiSummary: presentAiSummary(sub.aiSummary),
        }))
      ),
    })),
  };
}

export async function getSubmissionDetail(
  user: AuthUser,
  submissionId: string
) {
  if (user.role !== "RECRUITER") {
    throw new AppError(
      "FORBIDDEN",
      "Hanya recruiter yang dapat melihat detail kiriman karya.",
      403
    );
  }

  const submission = await findSubmissionDetailById(submissionId);
  if (!submission) {
    throw new AppError(
      "SUBMISSION_NOT_FOUND",
      "Kiriman karya tidak ditemukan.",
      404
    );
  }

  const appStage = submission.applicationStage;
  const application = appStage.application;
  const stage = appStage.stage;

  if (application.challenge.recruiterId !== user.id) {
    throw new AppError(
      "FORBIDDEN",
      "Anda tidak memiliki akses ke kiriman karya ini.",
      403
    );
  }

  return {
    id: submission.id,
    applicationId: appStage.applicationId,
    stageId: appStage.stageId,
    attemptNo: submission.attemptNo,
    repositoryUrl: submission.repositoryUrl,
    summary: submission.summary,
    submittedAt: submission.submittedAt.toISOString(),
    stageStatus: appStage.status,
    stageOutcome: appStage.outcome,
    overallStatus: application.overallStatus,
    activeStageId: application.activeStageId,
    appliedAt: application.appliedAt.toISOString(),
    candidate: application.candidate,
    challenge: {
      id: application.challenge.id,
      title: application.challenge.title,
      position: application.challenge.position,
    },
    stage: {
      id: stage.id,
      stageNumber: stage.stageNumber,
      name: stage.name,
      instructions: stage.instructions,
      passingThreshold: Number(stage.passingThreshold),
      rubricLocked: stage.rubricLockedAt !== null,
      criteria: stage.criteria,
    },
    assessmentStatus: submission.assessment ? "ASSESSED" : "PENDING",
    assessment: presentAssessment(submission.assessment),
    aiSummary: presentAiSummary(submission.aiSummary),
  };
}
