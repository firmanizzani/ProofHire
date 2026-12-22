import "server-only";
import { challengeRepository } from "@/repositories/challenge.repository";
import { AppError, AuthUser } from "@/types/api";
import { CreateChallengeInput } from "@/validations/challenge";

type ApplicationStatus = "NOT_APPLIED" | "APPLIED" | "SUBMITTED" | "ASSESSED";

function deriveStatus(app?: {
  applicationStages: {
    submissions: { assessment: { id: string } | null }[];
  }[];
}): ApplicationStatus {
  if (!app) return "NOT_APPLIED";
  const sub = app.applicationStages[0]?.submissions[0];
  if (!sub) return "APPLIED";
  return sub.assessment ? "ASSESSED" : "SUBMITTED";
}

export const challengeService = {
  async create(recruiterId: string, input: CreateChallengeInput) {
    const currentWeight = input.criteria.reduce((sum, c) => sum + c.weight, 0);
    if (currentWeight !== 100) {
      throw new AppError(
        "INVALID_TOTAL_WEIGHT",
        "Total bobot harus tepat 100%.",
        400,
        {
          currentWeight,
          requiredWeight: 100,
        },
      );
    }

    const created = await challengeRepository.create(recruiterId, input);
    const stage = created.stages[0];
    return {
      id: created.id,
      title: created.title,
      position: created.position,
      description: created.description,
      recruiterId: created.recruiterId,
      stage: {
        id: stage.id,
        stageNumber: stage.stageNumber,
        instructions: stage.instructions,
        criteria: stage.criteria.map(({ id, name, weight }) => ({
          id,
          name,
          weight,
        })),
        totalWeight: 100,
      },
      createdAt: created.createdAt,
    };
  },

  async list(user: AuthUser) {
    if (user.role === "RECRUITER") {
      const rows = await challengeRepository.listForRecruiter(user.id);
      return rows.map((c) => {
        const submissions = c.applications.flatMap((a) =>
          a.applicationStages.flatMap((as) => as.submissions),
        );
        return {
          id: c.id,
          title: c.title,
          position: c.position,
          description: c.description,
          applicationCount: c.applications.length,
          submissionCount: submissions.length,
          assessedCount: submissions.filter((s) => s.assessment !== null)
            .length,
        };
      });
    }

    const rows = await challengeRepository.listForCandidate(user.id);
    return rows.map((c) => ({
      id: c.id,
      title: c.title,
      position: c.position,
      description: c.description,
      recruiterName: c.recruiter.name,
      applicationStatus: deriveStatus(c.applications[0]),
    }));
  },

  async detail(challengeId: string, user: AuthUser) {
    if (user.role === "RECRUITER") {
      const c = await challengeRepository.findDetailForRecruiter(challengeId);
      // PDF 2.1 & API 6: 404 CHALLENGE_NOT_FOUND untuk tidak ditemukan / bukan miliknya
      if (!c || c.recruiterId !== user.id) {
        throw new AppError(
          "CHALLENGE_NOT_FOUND",
          "Tantangan tidak ditemukan.",
          404,
        );
      }
      const stage = c.stages[0];
      return {
        id: c.id,
        title: c.title,
        position: c.position,
        description: c.description,
        stage: {
          id: stage.id,
          stageNumber: stage.stageNumber,
          instructions: stage.instructions,
          criteria: stage.criteria,
          totalWeight: stage.criteria.reduce((s, cr) => s + cr.weight, 0),
        },
        submissions: stage.applicationStages.flatMap((as) =>
          as.submissions.map((sub) => ({
            id: sub.id,
            applicationId: as.applicationId,
            stageId: as.stageId,
            repositoryUrl: sub.repositoryUrl,
            summary: sub.summary,
            submittedAt: sub.submittedAt,
            candidate: as.application.candidate,
            assessmentStatus: sub.assessment ? "ASSESSED" : "PENDING",
            assessment: sub.assessment
              ? {
                  id: sub.assessment.id,
                  submissionId: sub.assessment.submissionId,
                  recruiterId: sub.assessment.recruiterId,
                  finalScore: Number(sub.assessment.finalScore),
                  scores: sub.assessment.scores.map((sc) => ({
                    criterionId: sc.criterionId,
                    score: sc.score,
                    criterionName: sc.criterion.name,
                    weight: sc.criterion.weight,
                    weightedScore: Number(
                      ((sc.score / 5) * sc.criterion.weight).toFixed(1),
                    ),
                  })),
                  assessedAt: sub.assessment.assessedAt,
                }
              : null,
          })),
        ),
      };
    }

    const c = await challengeRepository.findDetailForCandidate(
      challengeId,
      user.id,
    );
    if (!c)
      throw new AppError(
        "CHALLENGE_NOT_FOUND",
        "Tantangan tidak ditemukan.",
        404,
      );

    const app = c.applications[0];
    const appStage = app?.applicationStages[0];
    const sub = appStage?.submissions[0];
    return {
      id: c.id,
      title: c.title,
      position: c.position,
      description: c.description,
      recruiterName: c.recruiter.name,
      stage: c.stages[0],
      applicationStatus: deriveStatus(app),
      application: app
        ? {
            id: app.id,
            appliedAt: app.appliedAt,
            submission: sub
              ? {
                  id: sub.id,
                  applicationId: app.id,
                  stageId: appStage.stageId,
                  repositoryUrl: sub.repositoryUrl,
                  summary: sub.summary,
                  submittedAt: sub.submittedAt,
                }
              : null,
          }
        : null,
    };
  },
};
