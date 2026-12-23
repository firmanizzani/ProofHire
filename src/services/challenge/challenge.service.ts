import "server-only";
import { challengeRepository } from "@/repositories/challenge.repository";
import {
  assertStageOrder,
  assertTotalWeight,
  planStageChanges,
} from "@/services/challenge/challenge-rules";
import {
  AppError,
  ApplicationStageStatusType,
  ApplicationStatusType,
  AuthUser,
} from "@/types/api";
import {
  CreateChallengeInput,
  UpdateChallengeInput,
} from "@/validations/challenge";

/** Status ringkas Milestone 1 yang masih dipakai UI kandidat. */
type ApplicationStatus = "NOT_APPLIED" | "APPLIED" | "SUBMITTED" | "ASSESSED";

interface CandidateApplicationState {
  overallStatus: ApplicationStatusType;
  activeStageId: string | null;
  applicationStages: { stageId: string; status: ApplicationStageStatusType }[];
}

function deriveStatus(app?: CandidateApplicationState): ApplicationStatus {
  if (!app) return "NOT_APPLIED";
  if (app.overallStatus !== "BERJALAN") return "ASSESSED";
  const active = app.applicationStages.find(
    (item) => item.stageId === app.activeStageId
  );
  return active?.status === "MENUNGGU_PENILAIAN" ? "SUBMITTED" : "APPLIED";
}

/** Tahap yang sedang relevan: tahap aktif, tahap terakhir bila diterima, atau tahap pertama. */
function resolveCurrentStage<T extends { id: string }>(
  stages: T[],
  app?: CandidateApplicationState
): T | undefined {
  if (app?.overallStatus === "DITERIMA") return stages.at(-1);
  return stages.find((stage) => stage.id === app?.activeStageId) ?? stages[0];
}

function presentRecruiterStage(stage: {
  id: string;
  stageNumber: number;
  name: string;
  instructions: string;
  passingThreshold: unknown;
  rubricLockedAt: Date | null;
  criteria: {
    id: string;
    name: string;
    weight: number;
    minimumScore: number;
  }[];
}) {
  return {
    id: stage.id,
    stageNumber: stage.stageNumber,
    order: stage.stageNumber,
    name: stage.name,
    instructions: stage.instructions,
    passingThreshold: Number(stage.passingThreshold),
    rubricLockedAt: stage.rubricLockedAt?.toISOString() ?? null,
    isRubricLocked: stage.rubricLockedAt !== null,
    criteria: stage.criteria,
    totalWeight: stage.criteria.reduce((sum, item) => sum + item.weight, 0),
  };
}

export const challengeService = {
  async create(recruiterId: string, input: CreateChallengeInput) {
    assertStageOrder(input.stages.map((stage) => stage.order));
    for (const stage of input.stages) {
      assertTotalWeight(stage.criteria, stage.name);
    }

    const created = await challengeRepository.create(recruiterId, input);
    return {
      id: created.id,
      title: created.title,
      position: created.position,
      description: created.description,
      recruiterId: created.recruiterId,
      totalStages: created.stages.length,
      stages: created.stages.map(presentRecruiterStage),
      createdAt: created.createdAt,
    };
  },

  async update(
    recruiterId: string,
    challengeId: string,
    input: UpdateChallengeInput
  ) {
    const { stages, removeStageIds, ...fields } = input;
    const updated = await challengeRepository.updateWithLock(
      challengeId,
      fields,
      (locked) => {
        if (locked.recruiterId !== recruiterId) {
          throw new AppError(
            "FORBIDDEN",
            "Anda tidak memiliki akses untuk mengubah tantangan ini.",
            403
          );
        }
        return planStageChanges(
          locked.stages,
          { stages, removeStageIds },
          locked.hasApplications
        );
      }
    );
    const challenge = updated
      ? await challengeRepository.findDetailForRecruiter(challengeId)
      : null;
    if (!challenge) {
      throw new AppError(
        "CHALLENGE_NOT_FOUND",
        "Tantangan tidak ditemukan.",
        404
      );
    }

    return {
      id: challenge.id,
      title: challenge.title,
      position: challenge.position,
      description: challenge.description,
      totalStages: challenge.stages.length,
      isStageOrderLocked: challenge._count.applications > 0,
      stages: challenge.stages.map(presentRecruiterStage),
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
          totalStages: c._count.stages,
          applicationCount: c.applications.length,
          submissionCount: submissions.length,
          assessedCount: submissions.filter((s) => s.assessment !== null)
            .length,
        };
      });
    }

    const rows = await challengeRepository.listForCandidate(user.id);
    return rows.map((c) => {
      const app = c.applications[0];
      return {
        id: c.id,
        title: c.title,
        position: c.position,
        description: c.description,
        recruiterName: c.recruiter.name,
        totalStages: c.stages.length,
        applicationStatus: deriveStatus(app),
        application: app
          ? {
              id: app.id,
              overallStatus: app.overallStatus,
              activeStageId: app.activeStageId,
              currentStage:
                resolveCurrentStage(c.stages, app)?.stageNumber ?? 1,
            }
          : null,
      };
    });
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
        totalStages: c.stages.length,
        isStageOrderLocked: c._count.applications > 0,
        stages: c.stages.map(presentRecruiterStage),
        // `stage` dan `submissions` (tahap pertama) dipertahankan sementara
        // untuk halaman penilaian Milestone 1.
        stage: presentRecruiterStage(stage),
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
    const currentStage = resolveCurrentStage(c.stages, app);
    const appStage = app?.applicationStages.find(
      (item) => item.stageId === currentStage?.id,
    );
    // Setelah reaktivasi, kiriman lama hanya riwayat: tahap kembali BELUM_KIRIM.
    const sub =
      appStage && appStage.status !== "BELUM_KIRIM"
        ? appStage.submissions[0]
        : undefined;
    return {
      id: c.id,
      title: c.title,
      position: c.position,
      description: c.description,
      recruiterName: c.recruiter.name,
      totalStages: c.stages.length,
      stages: c.stages.map((stage) => ({
        ...stage,
        order: stage.stageNumber,
      })),
      // Tahap yang sedang relevan bagi kandidat; dipakai UI Milestone 1.
      stage: currentStage,
      applicationStatus: deriveStatus(app),
      application: app
        ? {
            id: app.id,
            appliedAt: app.appliedAt,
            overallStatus: app.overallStatus,
            activeStageId: app.activeStageId,
            currentStage: currentStage?.stageNumber ?? 1,
            submission: sub
              ? {
                  id: sub.id,
                  applicationId: app.id,
                  stageId: appStage!.stageId,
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
