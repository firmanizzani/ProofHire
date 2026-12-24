import type {
  AiSummaryData,
  ApplicationStatus,
  ApplicationSummaryDetail,
  AuditLogItem,
  ChallengeListItem,
  RecruiterChallengeItem,
  RubricCriterion,
  StageDecision,
  StageProgressStatus,
  StageSubmissionItem,
} from "@/types/recruiter-m2";

const USE_MOCK = process.env.NEXT_PUBLIC_USE_MOCK_API === "true";

interface ApiResponse<T> {
  success: boolean;
  message?: string;
  data?: T;
  error?: { code: string; message: string };
}

async function requestJson<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    ...options,
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      ...(options?.headers ?? {}),
    },
  });
  const json = (await res.json()) as ApiResponse<T>;
  if (!res.ok || !json.success || json.data === undefined) {
    throw new Error(json.error?.message ?? json.message ?? "Permintaan gagal diproses.");
  }
  return json.data;
}

interface BackendChallengeDetail {
  id: string;
  title: string;
  position: string;
  stages: {
    id: string;
    stageNumber: number;
    name: string;
    passingThreshold: number;
    criteria: RubricCriterion[];
  }[];
}

interface BackendChallengeSubmissions {
  challengeId: string;
  title: string;
  position: string;
  stages: {
    id: string;
    stageNumber: number;
    name: string;
    passingThreshold: number;
    submissions: {
      id: string;
      applicationId: string;
      attemptNo: number;
      repositoryUrl: string;
      summary: string;
      submittedAt: string;
      stageStatus: StageProgressStatus;
      overallStatus: ApplicationStatus;
      candidate: { id: string; name: string; email: string };
      assessment: {
        id: string;
        finalScore: number;
        decision: StageDecision;
        reason: string;
        assessedAt: string;
        scores: {
          criterionId: string;
          score: number;
          criterionName: string;
          weight: number;
          minimumScore: number;
        }[];
      } | null;
      aiSummary: {
        techStack: string[];
        claimedFeatures: string[];
        verificationItems: string[];
        generatedAt: string;
      } | null;
    }[];
  }[];
}

interface BackendSubmissionDetail {
  id: string;
  applicationId: string;
  attemptNo: number;
  repositoryUrl: string;
  summary: string;
  submittedAt: string;
  stageStatus: StageProgressStatus;
  overallStatus: ApplicationStatus;
  candidate: { id: string; name: string; email: string };
  assessment: {
    id: string;
    finalScore: number;
    decision: StageDecision;
    reason: string;
    assessedAt: string;
    scores: {
      criterionId: string;
      score: number;
      criterionName: string;
      weight: number;
      minimumScore: number;
    }[];
  } | null;
  aiSummary: {
    techStack: string[];
    claimedFeatures: string[];
    verificationItems: string[];
    generatedAt: string;
  } | null;
}

interface BackendAiSummaryPayload {
  status: "NOT_GENERATED" | "AVAILABLE" | "UNAVAILABLE";
  techStack?: string[];
  claimedFeatures?: string[];
  verificationItems?: string[];
  originalSummary?: string;
  reason?: string;
  canRetry?: boolean;
  generatedAt?: string;
}

interface BackendApplicationDetail {
  id: string;
  challengeId: string;
  challengeTitle: string;
  position: string;
  candidate: { id: string; name: string; email: string };
  overallStatus: ApplicationStatus;
  activeStageId: string | null;
  stages: {
    id: string;
    stageNumber: number;
    name: string;
    passingThreshold: number;
    criteria: RubricCriterion[];
    status: StageProgressStatus;
    outcome: StageDecision | null;
    submissions: {
      id: string;
      attemptNo: number;
      repositoryUrl: string;
      summary: string;
      submittedAt: string;
      assessment: {
        id: string;
        finalScore: number;
        decision: StageDecision;
        reason: string;
        assessedAt: string;
        scores: {
          criterionId: string;
          criterionName: string;
          weight: number;
          minimumScore?: number;
          score: number;
        }[];
      } | null;
    }[];
  }[];
}

interface BackendAuditLog {
  id: string;
  actorId: string | null;
  actorType: "SYSTEM" | "RECRUITER";
  action: string;
  beforeStatus: ApplicationStatus | null;
  afterStatus: ApplicationStatus;
  fromStageId: string | null;
  toStageId: string | null;
  reason: string | null;
  createdAt: string;
}

function normalizeAiSummary(
  payload: BackendAiSummaryPayload | null | undefined,
  fallbackSummary = ""
): AiSummaryData {
  if (!payload) {
    return {
      status: "NOT_GENERATED",
      techStack: [],
      claimedFeatures: [],
      verificationItems: [],
      originalSummary: fallbackSummary,
    };
  }
  return {
    status: payload.status,
    techStack: payload.techStack ?? [],
    claimedFeatures: payload.claimedFeatures ?? [],
    verificationItems: payload.verificationItems ?? [],
    originalSummary: payload.originalSummary ?? fallbackSummary,
    reason: payload.reason,
    canRetry: payload.canRetry,
    generatedAt: payload.generatedAt,
  };
}

export const m2RecruiterApi = {
  async listChallenges(): Promise<ChallengeListItem[]> {
    if (USE_MOCK) return [];
    const list = await requestJson<{ id: string; title: string; position: string }[]>(
      "/api/challenges"
    );
    return list.map((c) => ({ id: c.id, title: c.title, position: c.position }));
  },

  async getChallengeWorkspace(challengeId: string): Promise<RecruiterChallengeItem> {
    const [detail, submissionsRes] = await Promise.all([
      requestJson<BackendChallengeDetail>(`/api/challenges/${challengeId}`),
      requestJson<BackendChallengeSubmissions>(
        `/api/challenges/${challengeId}/submissions`
      ),
    ]);

    const subMap = new Map(submissionsRes.stages.map((s) => [s.id, s.submissions]));

    return {
      id: detail.id,
      title: detail.title,
      position: detail.position,
      stages: detail.stages.map((st) => ({
        id: st.id,
        stageNumber: st.stageNumber,
        name: st.name,
        passingThreshold: Number(st.passingThreshold),
        criteria: st.criteria ?? [],
        submissions: (subMap.get(st.id) ?? []).map((sub) => ({
          submissionId: sub.id,
          applicationId: sub.applicationId,
          attemptNo: sub.attemptNo,
          candidateName: sub.candidate.name,
          candidateEmail: sub.candidate.email,
          repositoryUrl: sub.repositoryUrl,
          summary: sub.summary,
          submittedAt: sub.submittedAt,
          stageStatus: sub.stageStatus,
          overallStatus: sub.overallStatus,
          aiSummary: sub.aiSummary
            ? {
                status: "AVAILABLE",
                techStack: sub.aiSummary.techStack ?? [],
                claimedFeatures: sub.aiSummary.claimedFeatures ?? [],
                verificationItems: sub.aiSummary.verificationItems ?? [],
                generatedAt: sub.aiSummary.generatedAt,
              }
            : {
                status: "NOT_GENERATED",
                techStack: [],
                claimedFeatures: [],
                verificationItems: [],
                originalSummary: sub.summary,
              },
          assessment: sub.assessment
            ? {
                id: sub.assessment.id,
                finalScore: Number(sub.assessment.finalScore),
                decision: sub.assessment.decision,
                reason: sub.assessment.reason,
                assessedAt: sub.assessment.assessedAt,
                scores: sub.assessment.scores,
              }
            : null,
        })),
      })),
    };
  },

  async getSubmissionDetail(submissionId: string): Promise<StageSubmissionItem> {
    const sub = await requestJson<BackendSubmissionDetail>(
      `/api/submissions/${submissionId}`
    );
    return {
      submissionId: sub.id,
      applicationId: sub.applicationId,
      attemptNo: sub.attemptNo,
      candidateName: sub.candidate.name,
      candidateEmail: sub.candidate.email,
      repositoryUrl: sub.repositoryUrl,
      summary: sub.summary,
      submittedAt: sub.submittedAt,
      stageStatus: sub.stageStatus,
      overallStatus: sub.overallStatus,
      aiSummary: sub.aiSummary
        ? {
            status: "AVAILABLE",
            techStack: sub.aiSummary.techStack ?? [],
            claimedFeatures: sub.aiSummary.claimedFeatures ?? [],
            verificationItems: sub.aiSummary.verificationItems ?? [],
            generatedAt: sub.aiSummary.generatedAt,
          }
        : {
            status: "NOT_GENERATED",
            techStack: [],
            claimedFeatures: [],
            verificationItems: [],
            originalSummary: sub.summary,
          },
      assessment: sub.assessment
        ? {
            id: sub.assessment.id,
            finalScore: Number(sub.assessment.finalScore),
            decision: sub.assessment.decision,
            reason: sub.assessment.reason,
            assessedAt: sub.assessment.assessedAt,
            scores: sub.assessment.scores,
          }
        : null,
    };
  },

  async getAiSummary(submissionId: string): Promise<AiSummaryData> {
    const data = await requestJson<BackendAiSummaryPayload>(
      `/api/submissions/${submissionId}/ai-summary`
    );
    return normalizeAiSummary(data);
  },

  async generateAiSummary(
    submissionId: string,
    regenerate = false
  ): Promise<AiSummaryData> {
    const res = await fetch(`/api/submissions/${submissionId}/ai-summary`, {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ regenerate }),
    });
    const json = (await res.json()) as ApiResponse<BackendAiSummaryPayload>;

    if (res.status === 503 && json.data) {
      return normalizeAiSummary(json.data);
    }

    if (!res.ok || !json.success || !json.data) {
      throw new Error(
        json.error?.message ?? json.message ?? "Gagal membuat ringkasan AI."
      );
    }

    return normalizeAiSummary(json.data);
  },

  async submitAssessment(
    submissionId: string,
    payload: { scores: { criterionId: string; score: number }[] }
  ): Promise<{ finalScore: number; decision: StageDecision; reason: string }> {
    return requestJson<{ finalScore: number; decision: StageDecision; reason: string }>(
      `/api/submissions/${submissionId}/assess`,
      {
        method: "POST",
        body: JSON.stringify({ scores: payload.scores }),
      }
    );
  },

  async getApplicationSummary(
    applicationId: string
  ): Promise<ApplicationSummaryDetail> {
    const [detail, logs] = await Promise.all([
      requestJson<BackendApplicationDetail>(`/api/applications/${applicationId}`),
      requestJson<BackendAuditLog[]>(`/api/applications/${applicationId}/audit-logs`),
    ]);

    const stageNameMap = new Map(detail.stages.map((st) => [st.id, st.name]));
    const activeStageName = detail.activeStageId
      ? (stageNameMap.get(detail.activeStageId) ?? "-")
      : "-";

    const auditLogs: AuditLogItem[] = logs.map((log) => ({
      id: log.id,
      actorId: log.actorId,
      actorType: log.actorType,
      action: log.action,
      beforeStatus: log.beforeStatus,
      afterStatus: log.afterStatus,
      fromStageId: log.fromStageId,
      toStageId: log.toStageId,
      stageFrom: log.fromStageId ? (stageNameMap.get(log.fromStageId) ?? log.fromStageId) : null,
      stageTo: log.toStageId ? (stageNameMap.get(log.toStageId) ?? log.toStageId) : null,
      reason: log.reason,
      createdAt: log.createdAt,
    }));

    return {
      applicationId: detail.id,
      candidateName: detail.candidate.name,
      candidateEmail: detail.candidate.email,
      challengeTitle: detail.challengeTitle,
      position: detail.position,
      overallStatus: detail.overallStatus,
      activeStageId: detail.activeStageId,
      activeStageName,
      stages: detail.stages.map((st) => {
        const minScoreMap = new Map(
          (st.criteria ?? []).map((cr) => [cr.id, cr.minimumScore])
        );
        return {
          stageId: st.id,
          stageNumber: st.stageNumber,
          stageName: st.name,
          status: st.status,
          outcome: st.outcome,
          passingThreshold: Number(st.passingThreshold),
          submissions: st.submissions.map((sub) => ({
            id: sub.id,
            attemptNo: sub.attemptNo,
            repositoryUrl: sub.repositoryUrl,
            summary: sub.summary,
            submittedAt: sub.submittedAt,
            assessment: sub.assessment
              ? {
                  id: sub.assessment.id,
                  finalScore: Number(sub.assessment.finalScore),
                  decision: sub.assessment.decision,
                  reason: sub.assessment.reason,
                  assessedAt: sub.assessment.assessedAt,
                  scores: sub.assessment.scores.map((sc) => ({
                    ...sc,
                    minimumScore:
                      sc.minimumScore ?? minScoreMap.get(sc.criterionId) ?? 0,
                  })),
                }
              : null,
          })),
        };
      }),
      auditLogs,
    };
  },

  async reactivateApplication(
    applicationId: string,
    reason: string
  ): Promise<ApplicationSummaryDetail> {
    await requestJson(`/api/applications/${applicationId}/reactivate`, {
      method: "POST",
      body: JSON.stringify({ reason }),
    });
    return this.getApplicationSummary(applicationId);
  },
};
