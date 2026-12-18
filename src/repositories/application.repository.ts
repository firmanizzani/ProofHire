import "server-only";
import { prisma } from "@/lib/prisma";

export async function findChallengeById(challengeId: string) {
  return prisma.challenge.findUnique({
    where: { id: challengeId },
    select: {
      id: true,
      recruiterId: true,
    },
  });
}

export async function findApplicationByCandidateAndChallenge(
  candidateId: string,
  challengeId: string
) {
  return prisma.application.findUnique({
    where: {
      candidateId_challengeId: {
        candidateId,
        challengeId,
      },
    },
    select: {
      id: true,
    },
  });
}

export async function createApplication(
  candidateId: string,
  challengeId: string
) {
  return prisma.application.create({
    data: {
      candidateId,
      challengeId,
    },
    select: {
      id: true,
      challengeId: true,
      candidateId: true,
      appliedAt: true,
    },
  });
}
