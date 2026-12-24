export type ApplicationStatus = "BERJALAN" | "GUGUR" | "DITERIMA";
export type StageProgressStatus =
  | "BELUM_KIRIM"
  | "MENUNGGU_PENILAIAN"
  | "DINILAI";
export type StageDecision = "LULUS" | "GUGUR";

export interface RubricCriterion {
  id: string;
  name: string;
  weight: number;
  minimumScore: number;
}

export interface AiSummaryData {
  status: "NOT_GENERATED" | "AVAILABLE" | "UNAVAILABLE";
  techStack: string[];
  claimedFeatures: string[];
  verificationItems: string[];
  originalSummary?: string;
  reason?: string;
  canRetry?: boolean;
  generatedAt?: string;
}

export interface SubmissionAssessment {
  id?: string;
  finalScore: number;
  decision: StageDecision;
  reason: string;
  assessedAt?: string;
  scores: {
    criterionId: string;
    score: number;
    criterionName?: string;
    weight?: number;
    minimumScore?: number;
  }[];
}

export interface StageSubmissionItem {
  submissionId: string;
  applicationId: string;
  attemptNo: number;
  candidateName: string;
  candidateEmail: string;
  repositoryUrl: string;
  summary: string;
  submittedAt: string;
  stageStatus: StageProgressStatus;
  overallStatus?: ApplicationStatus;
  aiSummary: AiSummaryData;
  assessment: SubmissionAssessment | null;
}

export interface RecruiterStage {
  id: string;
  stageNumber: number;
  name: string;
  passingThreshold: number;
  criteria: RubricCriterion[];
  submissions: StageSubmissionItem[];
}

export interface ChallengeListItem {
  id: string;
  title: string;
  position: string;
}

export interface RecruiterChallengeItem {
  id: string;
  title: string;
  position: string;
  stages: RecruiterStage[];
}

export interface StageSubmissionHistoryItem {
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
      minimumScore: number;
      score: number;
    }[];
  } | null;
}

export interface StageResultItem {
  stageId: string;
  stageNumber: number;
  stageName: string;
  status: StageProgressStatus;
  outcome: StageDecision | null;
  passingThreshold: number;
  submissions: StageSubmissionHistoryItem[];
}

export interface AuditLogItem {
  id: string;
  actorId: string | null;
  actorType: "SYSTEM" | "RECRUITER";
  action: string;
  beforeStatus: ApplicationStatus | null;
  afterStatus: ApplicationStatus;
  fromStageId: string | null;
  toStageId: string | null;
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
  overallStatus: ApplicationStatus;
  activeStageId: string | null;
  activeStageName: string;
  stages: StageResultItem[];
  auditLogs: AuditLogItem[];
}
