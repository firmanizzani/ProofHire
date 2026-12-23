export interface ApiSuccessResponse<T> {
  success: true;
  message: string;
  data: T;
}

export interface ApiErrorDetail {
  code: string;
  message: string;
}

export interface ApiErrorResponse {
  success: false;
  error: ApiErrorDetail;
}

export type ApiResponse<T> = ApiSuccessResponse<T> | ApiErrorResponse;

export type UserRole = "CANDIDATE" | "RECRUITER";

export type ApplicationStatusType = "BERJALAN" | "GUGUR" | "DITERIMA";

export type ApplicationStageStatusType =
  | "BELUM_KIRIM"
  | "MENUNGGU_PENILAIAN"
  | "DINILAI";

export type StageDecisionType = "LULUS" | "GUGUR";

export type AuditActorTypeValue = "SYSTEM" | "RECRUITER";

export type AuditActionType =
  | "APPLICATION_CREATED"
  | "STAGE_ADVANCED"
  | "APPLICATION_FAILED"
  | "APPLICATION_ACCEPTED"
  | "APPLICATION_REACTIVATED";

export interface AuthUser {
  id: string;
  email: string;
  role: UserRole;
}

export type ApiErrorCode =
  | "VALIDATION_ERROR"
  | "UNAUTHORIZED"
  | "FORBIDDEN"
  | "NOT_FOUND"
  | "EMAIL_EXISTS"
  | "EMAIL_ALREADY_EXISTS"
  | "INVALID_CREDENTIALS"
  | "CHALLENGE_NOT_FOUND"
  | "APPLICATION_NOT_FOUND"
  | "SUBMISSION_NOT_FOUND"
  | "STAGE_NOT_FOUND"
  | "ALREADY_APPLIED"
  | "DUPLICATE_APPLICATION"
  | "ALREADY_SUBMITTED"
  | "ALREADY_ASSESSED"
  | "STAGE_NOT_ACTIVE"
  | "INVALID_APPLICATION_STATUS"
  | "RUBRIC_LOCKED"
  | "STAGE_ORDER_LOCKED"
  | "INVALID_STAGE_ORDER"
  | "INVALID_TOTAL_WEIGHT"
  | "AI_UNAVAILABLE"
  | "INCOMPLETE_SCORES"
  | "INVALID_CRITERIA"
  | "INTERNAL_SERVER_ERROR"
  | (string & {});

export class AppError extends Error {
  public readonly status: number;
  public readonly code: ApiErrorCode;
  public readonly details?: unknown;

  constructor(
    code: ApiErrorCode,
    message: string,
    status = 400,
    details?: unknown
  ) {
    super(message);
    this.name = "AppError";
    this.code = code;
    this.status = status;
    this.details = details;
  }
}

export interface ApplyChallengeResponseData {
  id: string;
  applicationId: string;
  challengeId: string;
  candidateId: string;
  overallStatus: ApplicationStatusType;
  activeStageId: string;
  stageStatus: ApplicationStageStatusType;
  status: "APPLIED";
  appliedAt: string;
}

export interface SubmitWorkInput {
  stageId?: string;
  repositoryUrl: string;
  summary: string;
}

export interface SubmitWorkResponseData {
  id: string;
  submissionId: string;
  applicationId: string;
  stageId: string;
  attemptNo: number;
  repositoryUrl: string;
  summary: string;
  submittedAt: string;
  stageStatus: "MENUNGGU_PENILAIAN";
  status: "SUBMITTED";
}

export interface CriterionScoreInput {
  criterionId: string;
  score: number;
}

export interface AssessSubmissionInput {
  scores: CriterionScoreInput[];
}

export interface AssessedCriterionScore {
  criterionId: string;
  score: number;
  criterionName: string;
  weight: number;
  weightedScore: number;
}

export interface AssessSubmissionResponseData {
  id: string;
  assessmentId: string;
  submissionId: string;
  recruiterId: string;
  totalScore: number;
  finalScore: number;
  passingThreshold: number;
  decision: StageDecisionType;
  reason: string;
  overallStatus: ApplicationStatusType;
  assessedStageStatus: "DINILAI";
  nextStageId: string | null;
  nextStageStatus: ApplicationStageStatusType | null;
  scores: AssessedCriterionScore[];
  assessedAt: string;
}

export interface QualitativeFeedbackItem {
  dimension: string;
  label: "Sangat Baik" | "Baik" | "Cukup" | "Kurang";
}

export interface StageProgressItem {
  id: string;
  stageNumber: number;
  name: string;
  instructions: string;
  status: ApplicationStageStatusType;
  outcome: StageDecisionType | null;
  isLocked: boolean;
  feedback?: QualitativeFeedbackItem[];
}

export interface ApplicationProgressResponseData {
  applicationId: string;
  challengeId: string;
  challengeTitle: string;
  overallStatus: ApplicationStatusType;
  activeStageId: string | null;
  currentStage: number;
  totalStages: number;
  stages: StageProgressItem[];
}

export interface AuditLogItem {
  id: string;
  applicationId: string;
  actorId: string | null;
  actorType: AuditActorTypeValue;
  action: AuditActionType;
  beforeStatus: ApplicationStatusType | null;
  afterStatus: ApplicationStatusType;
  fromStageId: string | null;
  toStageId: string | null;
  reason: string;
  createdAt: string;
}

export interface ReactivateApplicationInput {
  reason: string;
}

export interface ReactivateApplicationResponseData {
  applicationId: string;
  overallStatus: "BERJALAN";
  activeStageId: string;
  stageStatus: "BELUM_KIRIM";
}

export interface AiSummaryAvailable {
  status: "AVAILABLE";
  techStack: string[];
  claimedFeatures: string[];
  verificationItems: string[];
  generatedAt: string;
}

export interface AiSummaryNotGenerated {
  status: "NOT_GENERATED";
  originalSummary: string;
}

export type AiSummaryUnavailableReason =
  | "INVALID_REPOSITORY_URL"
  | "README_NOT_FOUND"
  | "README_FETCH_FAILED"
  | "AI_FAILED";

export interface AiSummaryUnavailable {
  status: "UNAVAILABLE";
  reason: AiSummaryUnavailableReason;
  originalSummary: string;
  canRetry: boolean;
}
