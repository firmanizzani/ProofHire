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
  | "ALREADY_SUBMITTED"
  | "ALREADY_ASSESSED"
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
  challengeId: string;
  candidateId: string;
  status: "APPLIED";
  appliedAt: string;
}

export interface SubmitWorkInput {
  repositoryUrl: string;
  summary: string;
}

export interface SubmitWorkResponseData {
  id: string;
  applicationId: string;
  stageId: string;
  repositoryUrl: string;
  summary: string;
  submittedAt: string;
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
  submissionId: string;
  recruiterId: string;
  finalScore: number;
  scores: AssessedCriterionScore[];
  assessedAt: string;
}
