import type {
  ApplicationProgressResponseData,
  ApplicationStatusType,
} from "@/types/api";
import type { ApplicationStatus } from "@/types/challenge";

export interface CandidateListItem {
  id: string;
  title: string;
  position: string;
  applicationStatus: ApplicationStatus;
  application: { id: string; overallStatus: ApplicationStatusType } | null;
}

export interface CandidateStage {
  id: string;
  stageNumber: number;
  name: string;
  instructions: string;
}

export interface CandidateDetail {
  id: string;
  title: string;
  position: string;
  description: string;
  stages: CandidateStage[];
  application: {
    id: string;
    submission: { stageId: string; submittedAt: string } | null;
  } | null;
}

export type CandidateProgress = ApplicationProgressResponseData;
