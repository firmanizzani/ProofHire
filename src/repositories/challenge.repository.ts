import "server-only";
import { prisma } from "@/lib/prisma";
import { CreateChallengeInput } from "@/validations/challenge";

// Kriteria hanya disertakan untuk recruiter agar rubrik tidak bocor ke kandidat (PRD Fitur 3)
const challengeSelect = (includeCriteria: boolean) => ({
  id: true,
  recruiterId: true,
  title: true,
  position: true,
  description: true,
  createdAt: true,
  recruiter: { select: { id: true, name: true } },
  stages: {
    orderBy: { stageNumber: "asc" as const },
    select: {
      id: true,
      stageNumber: true,
      instructions: true,
      ...(includeCriteria
        ? { criteria: { select: { id: true, name: true, weight: true } } }
        : {}),
    },
  },
});

export const challengeRepository = {
  create: (recruiterId: string, input: CreateChallengeInput) =>
    prisma.challenge.create({
      data: {
        recruiterId,
        title: input.title,
        position: input.position,
        description: input.description,
        stages: {
          create: {
            stageNumber: 1,
            instructions: input.instructions,
            criteria: { create: input.criteria },
          },
        },
      },
      select: challengeSelect(true),
    }),

  list: (recruiterId?: string) =>
    prisma.challenge.findMany({
      where: recruiterId ? { recruiterId } : undefined,
      orderBy: { createdAt: "desc" },
      select: challengeSelect(Boolean(recruiterId)),
    }),

  findById: (id: string, includeCriteria: boolean) =>
    prisma.challenge.findUnique({
      where: { id },
      select: challengeSelect(includeCriteria),
    }),
};
