import { apiFetch } from "@/lib/api-client";
import type { SubmitWorkInput, SubmitWorkResponseData } from "@/types/api";
import type {
  CandidateDetail,
  CandidateListItem,
  CandidateProgress,
} from "@/types/candidate";

export const candidateChallengeApi = {
  list: () => apiFetch<CandidateListItem[]>("/api/challenges"),

  detail: (challengeId: string) =>
    apiFetch<CandidateDetail>(`/api/challenges/${challengeId}`),

  progress: (applicationId: string) =>
    apiFetch<CandidateProgress>(`/api/applications/${applicationId}/progress`),

  apply: (challengeId: string) =>
    apiFetch<{ applicationId: string }>(
      `/api/challenges/${challengeId}/apply`,
      { method: "POST" }
    ),

  submit: (applicationId: string, input: SubmitWorkInput) =>
    apiFetch<SubmitWorkResponseData>(
      `/api/applications/${applicationId}/submit`,
      { method: "POST", body: JSON.stringify(input) }
    ),
};
