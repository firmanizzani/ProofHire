import "server-only";
import { Prisma } from "@prisma/client";
import {
  createSubmission,
  findApplicationWithFirstStage,
  findSubmissionByApplicationAndStage,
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

  const application = await findApplicationWithFirstStage(applicationId);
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

  const firstStage = application.challenge.stages[0];
  if (!firstStage) {
    throw new AppError(
      "STAGE_NOT_FOUND",
      "Tahap tantangan belum tersedia.",
      404
    );
  }

  const existing = await findSubmissionByApplicationAndStage(
    application.id,
    firstStage.id
  );
  if (existing) {
    throw new AppError(
      "ALREADY_SUBMITTED",
      "Karya untuk tahap ini sudah dikirim.",
      409
    );
  }

  try {
    const submission = await createSubmission({
      applicationId: application.id,
      stageId: firstStage.id,
      repositoryUrl: input.repositoryUrl,
      summary: input.summary,
    });

    return {
      id: submission.id,
      applicationId: submission.applicationId,
      stageId: submission.stageId,
      repositoryUrl: submission.repositoryUrl,
      summary: submission.summary,
      submittedAt: submission.submittedAt.toISOString(),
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
