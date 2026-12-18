export type AssessmentStatus = "PENDING" | "ASSESSED";

export interface Criterion {
  id: string;
  name: string;
  weight: number;
}

export interface RecruiterStage {
  id: string;
  stageNumber: number;
  instructions: string;
  criteria: Criterion[];
  totalWeight: number;
}

export interface RecruiterChallengeSummary {
  id: string;
  title: string;
  position: string;
  description: string;
  applicationCount: number;
  submissionCount: number;
  assessedCount: number;
}

export interface AssessmentScoreResult {
  criterionId: string;
  score: number;
  criterionName: string;
  weight: number;
  weightedScore: number;
}

export interface AssessmentResult {
  id: string;
  submissionId: string;
  recruiterId: string;
  finalScore: number;
  scores: AssessmentScoreResult[];
  assessedAt: string;
}

export interface RecruiterSubmission {
  id: string;
  applicationId: string;
  stageId: string;
  repositoryUrl: string;
  summary: string;
  submittedAt: string;
  candidate: { id: string; name: string };
  assessmentStatus: AssessmentStatus;
  assessment: AssessmentResult | null;
}

export interface RecruiterChallengeDetail {
  id: string;
  title: string;
  position: string;
  description: string;
  stage: RecruiterStage;
  submissions: RecruiterSubmission[];
}

export interface CreateChallengePayload {
  title: string;
  position: string;
  description: string;
  instructions: string;
  criteria: Array<{ name: string; weight: number }>;
}

export interface CreatedChallenge {
  id: string;
  title: string;
  position: string;
  description: string;
  recruiterId: string;
  stage: RecruiterStage;
  createdAt: string;
}

export interface AssessPayload {
  scores: Array<{ criterionId: string; score: number }>;
}
