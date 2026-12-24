export type ApplicationStatus = "BERJALAN" | "GUGUR" | "DITERIMA";
export type StageProgressStatus =
  | "BELUM_KIRIM"
  | "MENUNGGU_PENILAIAN"
  | "DINILAI";
export type StageDecision = "LOLOS" | "GUGUR";

export interface RubricCriterion {
  id: string;
  name: string;
  weight: number;
  minScore: number;
}

export interface AiSummaryData {
  status: "IDLE" | "READY" | "FALLBACK";
  stack: string[];
  claimedFeatures: string[];
  itemsToVerify: string[];
  fallbackReason?: string;
  rawText?: string;
  generatedAt?: string;
}

export interface StageSubmissionItem {
  submissionId: string;
  applicationId: string;
  candidateName: string;
  candidateEmail: string;
  repositoryUrl: string;
  summary: string;
  readmeExcerpt: string;
  submittedAt: string;
  stageStatus: StageProgressStatus;
  aiSummary: AiSummaryData;
  assessment: {
    finalScore: number;
    decision: StageDecision;
    feedback: string;
    scores: { criterionId: string; score: number }[];
  } | null;
}

export interface RecruiterStage {
  id: string;
  stageNumber: number;
  name: string;
  passingThreshold: number;
  criteria: RubricCriterion[];
  submissions: StageSubmissionItem[];
}

export interface RecruiterChallengeItem {
  id: string;
  title: string;
  position: string;
  stages: RecruiterStage[];
}

export interface StageResultItem {
  stageId: string;
  stageNumber: number;
  stageName: string;
  status: StageProgressStatus;
  finalScore: number | null;
  passingThreshold: number;
  decision: StageDecision | null;
  feedback: string | null;
  criteriaScores: {
    criterionName: string;
    weight: number;
    minScore: number;
    score: number;
  }[];
}

export interface AuditLogItem {
  id: string;
  actorName: string;
  actorType: "RECRUITER" | "SISTEM";
  action: string;
  statusBefore: ApplicationStatus | null;
  statusAfter: ApplicationStatus;
  stageFrom: string | null;
  stageTo: string | null;
  reason: string | null;
  createdAt: string;
}

export interface ApplicationSummaryDetail {
  applicationId: string;
  candidateName: string;
  candidateEmail: string;
  challengeTitle: string;
  position: string;
  status: ApplicationStatus;
  activeStageName: string;
  stages: StageResultItem[];
  auditLogs: AuditLogItem[];
}
