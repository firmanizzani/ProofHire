import { apiFetch } from "@/lib/api-client";

export interface ServerStage {
  id: string;
  stageNumber: number;
  name: string;
  instructions: string;
  passingThreshold: number;
  isRubricLocked: boolean;
  criteria: {
    id: string;
    name: string;
    weight: number;
    minimumScore: number;
  }[];
}

export interface ServerChallenge {
  id: string;
  title: string;
  position: string;
  description: string;
  isStageOrderLocked?: boolean;
  stages: ServerStage[];
}

export interface CriterionPayload {
  id?: string;
  name: string;
  weight: number;
  minimumScore: number;
}

export interface StagePayload {
  id?: string;
  name: string;
  order: number;
  instructions: string;
  passingThreshold?: number;
  criteria?: CriterionPayload[];
}

export interface ChallengePayload {
  title: string;
  position: string;
  description: string;
  stages: StagePayload[];
  removeStageIds?: string[];
}

export const challengeApi = {
  detail: (id: string) => apiFetch<ServerChallenge>(`/api/challenges/${id}`),

  create: (payload: ChallengePayload) =>
    apiFetch<ServerChallenge>("/api/challenges", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  update: (id: string, payload: ChallengePayload) =>
    apiFetch<ServerChallenge>(`/api/challenges/${id}`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    }),
};
