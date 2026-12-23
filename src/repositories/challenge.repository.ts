import "server-only";
import { prisma } from "@/lib/prisma";
import { CreateChallengeInput } from "@/validations/challenge";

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
      include: {
        stages: {
          orderBy: { stageNumber: "asc" },
          include: { criteria: true },
        },
      },
    }),

  listForCandidate: (candidateId: string) =>
    prisma.challenge.findMany({
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        title: true,
        position: true,
        description: true,
        recruiter: { select: { name: true } },
        applications: {
          where: { candidateId },
          take: 1,
          select: {
            id: true,
            applicationStages: {
              take: 1,
              select: {
                submissions: {
                  orderBy: { attemptNo: "desc" },
                  take: 1,
                  select: { id: true, assessment: { select: { id: true } } },
                },
              },
            },
          },
        },
      },
    }),

  listForRecruiter: (recruiterId: string) =>
    prisma.challenge.findMany({
      where: { recruiterId },
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        title: true,
        position: true,
        description: true,
        applications: {
          select: {
            id: true,
            applicationStages: {
              select: {
                submissions: {
                  select: { id: true, assessment: { select: { id: true } } },
                },
              },
            },
          },
        },
      },
    }),

  findDetailForCandidate: (id: string, candidateId: string) =>
    prisma.challenge.findUnique({
      where: { id },
      select: {
        id: true,
        title: true,
        position: true,
        description: true,
        recruiter: { select: { name: true } },
        stages: {
          orderBy: { stageNumber: "asc" },
          take: 1,
          select: { id: true, stageNumber: true, instructions: true },
        },
        applications: {
          where: { candidateId },
          take: 1,
          select: {
            id: true,
            appliedAt: true,
            applicationStages: {
              take: 1,
              select: {
                stageId: true,
                submissions: {
                  orderBy: { attemptNo: "desc" },
                  take: 1,
                  select: {
                    id: true,
                    repositoryUrl: true,
                    summary: true,
                    submittedAt: true,
                    assessment: { select: { id: true } },
                  },
                },
              },
            },
          },
        },
      },
    }),

  findDetailForRecruiter: (id: string) =>
    prisma.challenge.findUnique({
      where: { id },
      select: {
        id: true,
        recruiterId: true,
        title: true,
        position: true,
        description: true,
        stages: {
          orderBy: { stageNumber: "asc" },
          take: 1,
          select: {
            id: true,
            stageNumber: true,
            instructions: true,
            criteria: { select: { id: true, name: true, weight: true } },
            applicationStages: {
              select: {
                applicationId: true,
                stageId: true,
                application: {
                  select: { candidate: { select: { id: true, name: true } } },
                },
                submissions: {
                  orderBy: { submittedAt: "desc" },
                  select: {
                    id: true,
                    repositoryUrl: true,
                    summary: true,
                    submittedAt: true,
                    assessment: {
                      select: {
                        id: true,
                        submissionId: true,
                        recruiterId: true,
                        finalScore: true,
                        assessedAt: true,
                        scores: {
                          select: {
                            criterionId: true,
                            score: true,
                            criterion: { select: { name: true, weight: true } },
                          },
                        },
                      },
                    },
                  },
                },
              },
            },
          },
        },
      },
    }),
};
