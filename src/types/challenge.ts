export type ApplicationStatus =
  | "NOT_APPLIED"
  | "APPLIED"
  | "SUBMITTED"
  | "ASSESSED";

export interface CandidateSubmission {
  id: string;
  applicationId?: string;
  stageId?: string;
  repositoryUrl: string;
  summary: string;
  submittedAt: string;
}

export interface CandidateApplication {
  id: string;
  status: ApplicationStatus;
  appliedAt: string;
  submission: CandidateSubmission | null;
}

export interface CandidateChallengeListItem {
  id: string;
  title: string;
  position: string;
  description: string;
  recruiterName: string;
  applicationStatus: ApplicationStatus;
}

export interface CandidateChallengeDetail extends CandidateChallengeListItem {
  instructions: string;
  stageNumber: number;
  guidebookUrl?: string;
  application: CandidateApplication | null;
}

export interface SubmitWorkPayload {
  repositoryUrl: string;
  summary: string;
}
