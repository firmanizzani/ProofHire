import "server-only";
import { Prisma } from "@prisma/client";
import {
  createMultiStageApplicationWithAudit,
  findApplicationByCandidateAndChallenge,
  findApplicationDetailById,
  findApplicationsByCandidate,
  findChallengeWithStages,
  reactivateApplicationWithAudit,
} from "@/repositories/application.repository";
import { mapScoreToFeedbackLabel } from "@/services/decision.service";
import {
  AppError,
  ApplicationProgressResponseData,
  ApplyChallengeResponseData,
  AuthUser,
  ReactivateApplicationInput,
  ReactivateApplicationResponseData,
  StageProgressItem,
} from "@/types/api";

export async function applyToChallenge(
  user: AuthUser,
  challengeId: string
): Promise<ApplyChallengeResponseData> {
  if (user.role !== "CANDIDATE") {
    throw new AppError(
      "FORBIDDEN",
      "Hanya kandidat yang dapat melamar tantangan.",
      403
    );
  }

  const challenge = await findChallengeWithStages(challengeId);
  if (!challenge) {
    throw new AppError(
      "CHALLENGE_NOT_FOUND",
      "Tantangan tidak ditemukan.",
      404
    );
  }

  const firstStage = challenge.stages[0];
  if (!firstStage) {
    throw new AppError(
      "STAGE_NOT_FOUND",
      "Tahap tantangan belum tersedia.",
      404
    );
  }

  const existing = await findApplicationByCandidateAndChallenge(
    user.id,
    challengeId
  );
  if (existing) {
    throw new AppError(
      "ALREADY_APPLIED",
      "Anda sudah melamar pada tantangan ini.",
      409
    );
  }

  try {
    const application = await createMultiStageApplicationWithAudit({
      candidateId: user.id,
      challengeId,
      stageIds: challenge.stages.map((s) => s.id),
      firstStageId: firstStage.id,
    });

    return {
      id: application.id,
      applicationId: application.id,
      challengeId: application.challengeId,
      candidateId: application.candidateId,
      overallStatus: application.overallStatus,
      activeStageId: application.activeStageId ?? firstStage.id,
      stageStatus: "BELUM_KIRIM",
      status: "APPLIED",
      appliedAt: application.appliedAt.toISOString(),
    };
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      throw new AppError(
        "ALREADY_APPLIED",
        "Anda sudah melamar pada tantangan ini.",
        409
      );
    }
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2003"
    ) {
      throw new AppError(
        "STAGE_NOT_FOUND",
        "Susunan tahap tantangan baru saja berubah. Silakan coba lagi.",
        409
      );
    }
    throw error;
  }
}

export async function listCandidateApplications(user: AuthUser) {
  if (user.role !== "CANDIDATE") {
    throw new AppError(
      "FORBIDDEN",
      "Hanya kandidat yang dapat melihat daftar lamarannya.",
      403
    );
  }

  const rows = await findApplicationsByCandidate(user.id);
  return rows.map((app) => {
    const stageStateById = new Map(
      app.applicationStages.map((s) => [s.stageId, s])
    );

    return {
      id: app.id,
      challengeId: app.challengeId,
      challengeTitle: app.challenge.title,
      position: app.challenge.position,
      recruiterName: app.challenge.recruiter.name,
      overallStatus: app.overallStatus,
      activeStageId: app.activeStageId,
      appliedAt: app.appliedAt.toISOString(),
      updatedAt: app.updatedAt.toISOString(),
      totalStages: app.challenge.stages.length,
      stages: app.challenge.stages.map((stage) => {
        const state = stageStateById.get(stage.id);
        return {
          id: stage.id,
          stageNumber: stage.stageNumber,
          name: stage.name,
          status: state?.status ?? "BELUM_KIRIM",
          outcome: state?.outcome ?? null,
        };
      }),
    };
  });
}

export async function getApplicationDetail(
  user: AuthUser,
  applicationId: string
) {
  const app = await findApplicationDetailById(applicationId);
  if (!app) {
    throw new AppError(
      "APPLICATION_NOT_FOUND",
      "Lamaran tidak ditemukan.",
      404
    );
  }

  const isCandidateOwner =
    user.role === "CANDIDATE" && app.candidateId === user.id;
  const isRecruiterOwner =
    user.role === "RECRUITER" && app.challenge.recruiterId === user.id;

  if (!isCandidateOwner && !isRecruiterOwner) {
    throw new AppError(
      "FORBIDDEN",
      "Anda tidak memiliki akses ke lamaran ini.",
      403
    );
  }

  const appStageByStageId = new Map(
    app.applicationStages.map((s) => [s.stageId, s])
  );

  if (isCandidateOwner) {
    // Candidate never receives raw scores, weights, thresholds, or minimumScore
    return {
      id: app.id,
      challengeId: app.challengeId,
      challengeTitle: app.challenge.title,
      position: app.challenge.position,
      description: app.challenge.description,
      recruiterName: app.challenge.recruiter.name,
      overallStatus: app.overallStatus,
      activeStageId: app.activeStageId,
      appliedAt: app.appliedAt.toISOString(),
      stages: app.challenge.stages.map((stage) => {
        const appStage = appStageByStageId.get(stage.id);
        const latestSubmission = appStage?.submissions[0] ?? null;

        return {
          id: stage.id,
          stageNumber: stage.stageNumber,
          name: stage.name,
          instructions: stage.instructions,
          status: appStage?.status ?? "BELUM_KIRIM",
          outcome: appStage?.outcome ?? null,
          submission: latestSubmission
            ? {
                id: latestSubmission.id,
                repositoryUrl: latestSubmission.repositoryUrl,
                summary: latestSubmission.summary,
                attemptNo: latestSubmission.attemptNo,
                submittedAt: latestSubmission.submittedAt.toISOString(),
              }
            : null,
          feedback:
            appStage?.status === "DINILAI" && latestSubmission?.assessment
              ? latestSubmission.assessment.scores.map((sc) => ({
                  dimension: sc.criterion.name,
                  label: mapScoreToFeedbackLabel(sc.score),
                }))
              : [],
        };
      }),
    };
  }

  return {
    id: app.id,
    challengeId: app.challengeId,
    challengeTitle: app.challenge.title,
    position: app.challenge.position,
    candidate: app.candidate,
    overallStatus: app.overallStatus,
    activeStageId: app.activeStageId,
    appliedAt: app.appliedAt.toISOString(),
    stages: app.challenge.stages.map((stage) => {
      const appStage = appStageByStageId.get(stage.id);
      return {
        id: stage.id,
        stageNumber: stage.stageNumber,
        name: stage.name,
        instructions: stage.instructions,
        passingThreshold: Number(stage.passingThreshold),
        rubricLockedAt: stage.rubricLockedAt?.toISOString() ?? null,
        criteria: stage.criteria,
        status: appStage?.status ?? "BELUM_KIRIM",
        outcome: appStage?.outcome ?? null,
        submissions: (appStage?.submissions ?? []).map((sub) => ({
          id: sub.id,
          repositoryUrl: sub.repositoryUrl,
          summary: sub.summary,
          attemptNo: sub.attemptNo,
          submittedAt: sub.submittedAt.toISOString(),
          assessment: sub.assessment
            ? {
                id: sub.assessment.id,
                finalScore: Number(sub.assessment.finalScore),
                decision: sub.assessment.decision,
                reason: sub.assessment.reason,
                assessedAt: sub.assessment.assessedAt.toISOString(),
                scores: sub.assessment.scores.map((sc) => ({
                  criterionId: sc.criterionId,
                  criterionName: sc.criterion.name,
                  weight: sc.criterion.weight,
                  score: sc.score,
                })),
              }
            : null,
        })),
      };
    }),
  };
}

export async function getApplicationProgress(
  user: AuthUser,
  applicationId: string
): Promise<ApplicationProgressResponseData> {
  if (user.role !== "CANDIDATE") {
    throw new AppError(
      "FORBIDDEN",
      "Hanya kandidat yang dapat melihat progress lamaran.",
      403
    );
  }

  const app = await findApplicationDetailById(applicationId);
  if (!app) {
    throw new AppError(
      "APPLICATION_NOT_FOUND",
      "Lamaran tidak ditemukan.",
      404
    );
  }

  if (app.candidateId !== user.id) {
    throw new AppError(
      "FORBIDDEN",
      "Anda tidak memiliki akses ke lamaran ini.",
      403
    );
  }

  const stages = app.challenge.stages;
  const totalStages = stages.length;
  const appStageByStageId = new Map(
    app.applicationStages.map((s) => [s.stageId, s])
  );

  const activeStage = app.activeStageId
    ? stages.find((s) => s.id === app.activeStageId)
    : null;
  const currentStage =
    app.overallStatus === "DITERIMA"
      ? totalStages
      : (activeStage?.stageNumber ?? 1);

  const progressStages: StageProgressItem[] = stages.map((stage) => {
    const appStage = appStageByStageId.get(stage.id);
    const status = appStage?.status ?? "BELUM_KIRIM";
    const outcome = appStage?.outcome ?? null;
    const isLocked =
      app.overallStatus !== "DITERIMA" && stage.stageNumber > currentStage;
    const latestAssessment = appStage?.submissions[0]?.assessment ?? null;

    const item: StageProgressItem = {
      id: stage.id,
      stageNumber: stage.stageNumber,
      name: stage.name,
      instructions: stage.instructions,
      status,
      outcome,
      isLocked,
    };

    if (status === "DINILAI" && latestAssessment) {
      item.feedback = latestAssessment.scores.map((sc) => ({
        dimension: sc.criterion.name,
        label: mapScoreToFeedbackLabel(sc.score),
      }));
    }

    return item;
  });

  return {
    applicationId: app.id,
    challengeId: app.challengeId,
    challengeTitle: app.challenge.title,
    overallStatus: app.overallStatus,
    activeStageId: app.activeStageId,
    currentStage,
    totalStages,
    stages: progressStages,
  };
}

export async function reactivateApplication(
  user: AuthUser,
  applicationId: string,
  input: ReactivateApplicationInput
): Promise<ReactivateApplicationResponseData> {
  if (user.role !== "RECRUITER") {
    throw new AppError(
      "FORBIDDEN",
      "Hanya recruiter yang dapat mereaktivasi kandidat.",
      403
    );
  }

  const app = await findApplicationDetailById(applicationId);
  if (!app) {
    throw new AppError(
      "APPLICATION_NOT_FOUND",
      "Lamaran tidak ditemukan.",
      404
    );
  }

  if (app.challenge.recruiterId !== user.id) {
    throw new AppError(
      "FORBIDDEN",
      "Anda tidak memiliki akses untuk mereaktivasi lamaran pada tantangan ini.",
      403
    );
  }

  if (app.overallStatus !== "GUGUR") {
    throw new AppError(
      "INVALID_APPLICATION_STATUS",
      "Hanya lamaran berstatus GUGUR yang dapat direaktivasi.",
      409
    );
  }

  const failedStage =
    (app.activeStageId
      ? app.applicationStages.find((s) => s.stageId === app.activeStageId)
      : undefined) ??
    app.applicationStages.find((s) => s.outcome === "GUGUR");

  if (!failedStage) {
    throw new AppError(
      "STAGE_NOT_FOUND",
      "Tahap gagal yang akan direaktivasi tidak ditemukan.",
      404
    );
  }

  return reactivateApplicationWithAudit({
    applicationId: app.id,
    stageId: failedStage.stageId,
    recruiterId: user.id,
    reason: input.reason,
  });
}
