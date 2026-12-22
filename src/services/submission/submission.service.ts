import "server-only";
import { Prisma } from "@prisma/client";
import {
  createStageSubmission,
  findApplicationForSubmission,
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
