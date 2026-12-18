export type ApplicationStatus =
  | "NOT_APPLIED"
  | "APPLIED"
  | "SUBMITTED"
  | "ASSESSED";

export interface CandidateSubmission {
  id: string;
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

export interface CandidateChallenge {
  id: string;
  title: string;
  role: string;
  level: string;
  shortDescription: string;
  instructions: string;
  guidebookUrl?: string;
  stageLabel: string;
  application: CandidateApplication | null;
}

export interface SubmitWorkPayload {
  repositoryUrl: string;
  summary: string;
}
