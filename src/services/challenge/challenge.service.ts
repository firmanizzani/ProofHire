import "server-only";
import { challengeRepository } from "@/repositories/challenge.repository";
import { AppError, AuthUser } from "@/types/api";
import { CreateChallengeInput } from "@/validations/challenge";

export const challengeService = {
  create: (recruiterId: string, input: CreateChallengeInput) =>
    challengeRepository.create(recruiterId, input),

  list: (user: AuthUser) =>
    challengeRepository.list(user.role === "RECRUITER" ? user.id : undefined),

  async detail(challengeId: string, user: AuthUser) {
    const isRecruiter = user.role === "RECRUITER";
    const challenge = await challengeRepository.findById(
      challengeId,
      isRecruiter,
    );
    if (!challenge)
      throw new AppError("NOT_FOUND", "Tantangan tidak ditemukan.", 404);
    if (isRecruiter && challenge.recruiterId !== user.id) {
      throw new AppError(
        "FORBIDDEN",
        "Anda tidak memiliki akses ke tantangan ini.",
        403,
      );
    }
    return challenge;
  },
};
