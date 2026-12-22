import "server-only";
import { Prisma, StageDecision } from "@prisma/client";
import { prisma } from "@/lib/prisma";

export async function findSubmissionForAssessment(submissionId: string) {
  return prisma.submission.findUnique({
    where: { id: submissionId },
    select: {
      id: true,
      assessment: {
        select: {
          id: true,
        },
      },
      applicationStage: {
        select: {
          id: true,
          stageId: true,
          stage: {
            select: {
              id: true,
              passingThreshold: true,
              challenge: {
                select: {
                  recruiterId: true,
                },
              },
              criteria: {
                select: {
                  id: true,
                  name: true,
                  weight: true,
                },
              },
            },
          },
        },
      },
    },
  });
}

export async function createAssessmentWithScores(input: {
  submissionId: string;
  recruiterId: string;
  finalScore: number;
  decision: StageDecision;
  reason: string;
  scores: Array<{ criterionId: string; score: number }>;
}) {
  return prisma.$transaction(async (tx) => {
    return tx.assessment.create({
      data: {
        submissionId: input.submissionId,
        recruiterId: input.recruiterId,
        finalScore: new Prisma.Decimal(input.finalScore.toFixed(1)),
        decision: input.decision,
        reason: input.reason,
        scores: {
          create: input.scores.map((item) => ({
            criterionId: item.criterionId,
            score: item.score,
          })),
        },
      },
      select: {
        id: true,
        submissionId: true,
        recruiterId: true,
        finalScore: true,
        assessedAt: true,
      },
    });
  });
}
