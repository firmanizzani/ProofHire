import "server-only";
import { Prisma } from "@prisma/client";
import {
  createApplication,
  findApplicationByCandidateAndChallenge,
  findChallengeById,
} from "@/repositories/application.repository";
import {
  AppError,
  ApplyChallengeResponseData,
  AuthUser,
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

  const challenge = await findChallengeById(challengeId);
  if (!challenge) {
    throw new AppError(
      "CHALLENGE_NOT_FOUND",
      "Tantangan tidak ditemukan.",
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
    const application = await createApplication(user.id, challengeId);
    return {
      id: application.id,
      challengeId: application.challengeId,
      candidateId: application.candidateId,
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
    throw error;
  }
}
