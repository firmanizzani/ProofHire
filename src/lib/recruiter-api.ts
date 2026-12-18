import { ApiClientError, USE_MOCK_API, apiFetch } from "@/lib/api-client";
import type {
  AssessPayload,
  AssessmentResult,
  AssessmentScoreResult,
  CreateChallengePayload,
  CreatedChallenge,
  Criterion,
  RecruiterChallengeDetail,
  RecruiterChallengeSummary,
  RecruiterStage,
  RecruiterSubmission,
} from "@/types/recruiter";

interface RawCriterion {
  id: string;
  name: string;
  weight: number | string;
}

interface RawStage {
  id: string;
  stageNumber: number;
  instructions: string;
  criteria?: RawCriterion[];
}

interface RawScore {
  criterionId: string;
  score: number;
  criterionName?: string;
  weight?: number | string;
  weightedScore?: number | string;
}

interface RawAssessment {
  id: string;
  submissionId: string;
  recruiterId: string;
  finalScore: number | string;
  scores?: RawScore[];
  assessedAt: string;
}

interface RawSubmission {
  id: string;
  applicationId: string;
  stageId: string;
  repositoryUrl: string;
  summary: string;
  submittedAt: string;
  candidate?: { id: string; name: string };
  assessmentStatus?: "PENDING" | "ASSESSED";
  assessment?: RawAssessment | null;
}

interface RawChallenge {
  id: string;
  title: string;
  position: string;
  description: string;
  recruiterId?: string;
  createdAt?: string;
  stage?: RawStage;
  stages?: RawStage[];
  submissions?: RawSubmission[];
  applicationCount?: number;
  submissionCount?: number;
  assessedCount?: number;
}

function toNumber(value: unknown, fallback = 0): number {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function roundHalfUp(value: number): number {
  return Math.round((value + Number.EPSILON) * 10) / 10;
}

function normalizeCriteria(raw?: RawCriterion[]): Criterion[] {
  return (raw ?? []).map((item) => ({
    id: item.id,
    name: item.name,
    weight: toNumber(item.weight),
  }));
}

function normalizeStage(raw: RawStage | undefined): RecruiterStage {
  if (!raw) {
    throw new ApiClientError(
      "INVALID_RESPONSE",
      "Data tahap tantangan tidak ditemukan pada respons server.",
      500
    );
  }
  const criteria = normalizeCriteria(raw.criteria);
  return {
    id: raw.id,
    stageNumber: raw.stageNumber,
    instructions: raw.instructions,
    criteria,
    totalWeight: criteria.reduce((sum, item) => sum + item.weight, 0),
  };
}

function normalizeAssessment(
  raw: RawAssessment,
  criteria: Criterion[]
): AssessmentResult {
  const scores: AssessmentScoreResult[] = (raw.scores ?? []).map((item) => {
    const matched = criteria.find((c) => c.id === item.criterionId);
    const weight = toNumber(item.weight, matched?.weight ?? 0);
    return {
      criterionId: item.criterionId,
      score: item.score,
      criterionName: item.criterionName ?? matched?.name ?? "-",
      weight,
      weightedScore: toNumber(
        item.weightedScore,
        roundHalfUp((item.score / 5) * weight)
      ),
    };
  });
  return {
    id: raw.id,
    submissionId: raw.submissionId,
    recruiterId: raw.recruiterId,
    finalScore: toNumber(raw.finalScore),
    scores,
    assessedAt: raw.assessedAt,
  };
}

function normalizeSubmission(
  raw: RawSubmission,
  criteria: Criterion[]
): RecruiterSubmission {
  const assessment = raw.assessment
    ? normalizeAssessment(raw.assessment, criteria)
    : null;
  return {
    id: raw.id,
    applicationId: raw.applicationId,
    stageId: raw.stageId,
    repositoryUrl: raw.repositoryUrl,
    summary: raw.summary,
    submittedAt: raw.submittedAt,
    candidate: raw.candidate ?? { id: "", name: "Kandidat" },
    assessmentStatus: assessment ? "ASSESSED" : raw.assessmentStatus ?? "PENDING",
    assessment,
  };
}

function normalizeDetail(raw: RawChallenge): RecruiterChallengeDetail {
  const stage = normalizeStage(raw.stage ?? raw.stages?.[0]);
  return {
    id: raw.id,
    title: raw.title,
    position: raw.position,
    description: raw.description,
    stage,
    submissions: (raw.submissions ?? []).map((item) =>
      normalizeSubmission(item, stage.criteria)
    ),
  };
}

function normalizeCreated(raw: RawChallenge): CreatedChallenge {
  return {
    id: raw.id,
    title: raw.title,
    position: raw.position,
    description: raw.description,
    recruiterId: raw.recruiterId ?? "",
    stage: normalizeStage(raw.stage ?? raw.stages?.[0]),
    createdAt: raw.createdAt ?? new Date().toISOString(),
  };
}

function normalizeSummary(raw: RawChallenge): RecruiterChallengeSummary {
  return {
    id: raw.id,
    title: raw.title,
    position: raw.position,
    description: raw.description,
    applicationCount: raw.applicationCount ?? 0,
    submissionCount: raw.submissionCount ?? 0,
    assessedCount: raw.assessedCount ?? 0,
  };
}

const MOCK_STORE_KEY = "proofhire_mock_recruiter_v1";
const MOCK_RECRUITER_ID = "usr-rec-1";

interface MockChallenge {
  id: string;
  recruiterId: string;
  title: string;
  position: string;
  description: string;
  createdAt: string;
  stage: RecruiterStage;
  submissions: RecruiterSubmission[];
}

function delay(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function makeId(prefix: string) {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return `${prefix}-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
}

function buildInitialMock(): MockChallenge[] {
  const frontendCriteria: Criterion[] = [
    { id: "crt-f-1", name: "Fungsionalitas", weight: 40 },
    { id: "crt-f-2", name: "Kualitas kode", weight: 35 },
    { id: "crt-f-3", name: "Dokumentasi", weight: 25 },
  ];
  const backendCriteria: Criterion[] = [
    { id: "crt-b-1", name: "Fungsionalitas", weight: 35 },
    { id: "crt-b-2", name: "Kualitas kode", weight: 25 },
    { id: "crt-b-3", name: "Desain API", weight: 20 },
    { id: "crt-b-4", name: "Dokumentasi", weight: 20 },
  ];

  const ravaAssessment: AssessmentResult = {
    id: "asm-1",
    submissionId: "sub-f-2",
    recruiterId: MOCK_RECRUITER_ID,
    finalScore: 78,
    assessedAt: "2026-12-17T08:00:00.000Z",
    scores: [
      {
        criterionId: "crt-f-1",
        score: 4,
        criterionName: "Fungsionalitas",
        weight: 40,
        weightedScore: 32,
      },
      {
        criterionId: "crt-f-2",
        score: 3,
        criterionName: "Kualitas kode",
        weight: 35,
        weightedScore: 21,
      },
      {
        criterionId: "crt-f-3",
        score: 5,
        criterionName: "Dokumentasi",
        weight: 25,
        weightedScore: 25,
      },
    ],
  };

  return [
    {
      id: "chl-rec-1",
      recruiterId: MOCK_RECRUITER_ID,
      title: "Landing Page Responsif untuk Produk Fiktif",
      position: "Frontend Engineer",
      description: "Bangun landing page dari brief desain yang diberikan.",
      createdAt: "2026-12-15T08:00:00.000Z",
      stage: {
        id: "stg-f-1",
        stageNumber: 1,
        instructions:
          "Gunakan HTML, CSS, dan JavaScript. Kumpulkan tautan repository GitHub beserta ringkasan keputusan desainmu.",
        criteria: frontendCriteria,
        totalWeight: 100,
      },
      submissions: [
        {
          id: "sub-f-1",
          applicationId: "app-f-1",
          stageId: "stg-f-1",
          repositoryUrl: "https://github.com/caca/landing-proofhire",
          summary:
            "Saya membangun landing page dengan HTML, CSS, dan sedikit JavaScript. Fokus pada layout responsif dan komponen yang konsisten.",
          submittedAt: "2026-12-17T03:24:00.000Z",
          candidate: { id: "usr-cand-1", name: "Caca Pratama" },
          assessmentStatus: "PENDING",
          assessment: null,
        },
        {
          id: "sub-f-2",
          applicationId: "app-f-2",
          stageId: "stg-f-1",
          repositoryUrl: "https://github.com/raka/landing-kopi",
          summary:
            "Landing page kedai kopi dengan grid responsif dan animasi ringan menggunakan CSS.",
          submittedAt: "2026-12-16T14:10:00.000Z",
          candidate: { id: "usr-cand-2", name: "Raka Mahendra" },
          assessmentStatus: "ASSESSED",
          assessment: ravaAssessment,
        },
        {
          id: "sub-f-3",
          applicationId: "app-f-3",
          stageId: "stg-f-1",
          repositoryUrl: "https://github.com/nadia/landing-batik",
          summary:
            "Halaman produk batik dengan fokus aksesibilitas dan struktur HTML semantik.",
          submittedAt: "2026-12-16T07:02:00.000Z",
          candidate: { id: "usr-cand-3", name: "Nadia Putri" },
          assessmentStatus: "PENDING",
          assessment: null,
        },
      ],
    },
    {
      id: "chl-rec-2",
      recruiterId: MOCK_RECRUITER_ID,
      title: "REST API Layanan Antrean Klinik",
      position: "Backend Engineer",
      description: "Membangun REST API antrean klinik.",
      createdAt: "2026-12-14T08:00:00.000Z",
      stage: {
        id: "stg-b-1",
        stageNumber: 1,
        instructions: "Buat REST API dengan database relasional.",
        criteria: backendCriteria,
        totalWeight: 100,
      },
      submissions: [
        {
          id: "sub-b-1",
          applicationId: "app-b-1",
          stageId: "stg-b-1",
          repositoryUrl: "https://github.com/dimas/clinic-api",
          summary: "REST API menggunakan PostgreSQL dan validasi Zod.",
          submittedAt: "2026-12-17T10:00:00.000Z",
          candidate: { id: "usr-cand-4", name: "Dimas Putra" },
          assessmentStatus: "PENDING",
          assessment: null,
        },
      ],
    },
  ];
}

function readMock(): MockChallenge[] {
  if (typeof window === "undefined") return buildInitialMock();
  const raw = window.sessionStorage.getItem(MOCK_STORE_KEY);
  if (!raw) {
    const initial = buildInitialMock();
    window.sessionStorage.setItem(MOCK_STORE_KEY, JSON.stringify(initial));
    return initial;
  }
  try {
    return JSON.parse(raw) as MockChallenge[];
  } catch {
    return buildInitialMock();
  }
}

function writeMock(data: MockChallenge[]) {
  if (typeof window === "undefined") return;
  window.sessionStorage.setItem(MOCK_STORE_KEY, JSON.stringify(data));
}

export const recruiterApi = {
  async listChallenges(): Promise<RecruiterChallengeSummary[]> {
    if (!USE_MOCK_API) {
      const data = await apiFetch<RawChallenge[]>("/api/challenges", {
        method: "GET",
      });
      return data.map(normalizeSummary);
    }

    await delay(300);
    return readMock().map((item) => ({
      id: item.id,
      title: item.title,
      position: item.position,
      description: item.description,
      applicationCount: item.submissions.length,
      submissionCount: item.submissions.length,
      assessedCount: item.submissions.filter(
        (s) => s.assessmentStatus === "ASSESSED"
      ).length,
    }));
  },

  async getChallenge(id: string): Promise<RecruiterChallengeDetail> {
    if (!USE_MOCK_API) {
      const data = await apiFetch<RawChallenge>(`/api/challenges/${id}`, {
        method: "GET",
      });
      return normalizeDetail(data);
    }

    await delay(350);
    const found = readMock().find((item) => item.id === id);
    if (!found) {
      throw new ApiClientError(
        "CHALLENGE_NOT_FOUND",
        "Tantangan tidak ditemukan.",
        404
      );
    }
    return {
      id: found.id,
      title: found.title,
      position: found.position,
      description: found.description,
      stage: found.stage,
      submissions: found.submissions,
    };
  },

  async createChallenge(
    payload: CreateChallengePayload
  ): Promise<CreatedChallenge> {
    if (!USE_MOCK_API) {
      const data = await apiFetch<RawChallenge>("/api/challenges", {
        method: "POST",
        body: JSON.stringify(payload),
      });
      return normalizeCreated(data);
    }

    await delay(600);
    const total = payload.criteria.reduce((sum, item) => sum + item.weight, 0);
    if (total !== 100) {
      throw new ApiClientError(
        "INVALID_TOTAL_WEIGHT",
        "Total bobot harus tepat 100%.",
        400
      );
    }

    const stage: RecruiterStage = {
      id: makeId("stg"),
      stageNumber: 1,
      instructions: payload.instructions,
      criteria: payload.criteria.map((item) => ({
        id: makeId("crt"),
        name: item.name,
        weight: item.weight,
      })),
      totalWeight: total,
    };
    const created: MockChallenge = {
      id: makeId("chl"),
      recruiterId: MOCK_RECRUITER_ID,
      title: payload.title,
      position: payload.position,
      description: payload.description,
      createdAt: new Date().toISOString(),
      stage,
      submissions: [],
    };
    writeMock([created, ...readMock()]);
    return {
      id: created.id,
      title: created.title,
      position: created.position,
      description: created.description,
      recruiterId: created.recruiterId,
      stage,
      createdAt: created.createdAt,
    };
  },

  async assess(
    submissionId: string,
    payload: AssessPayload,
    criteria: Criterion[]
  ): Promise<AssessmentResult> {
    if (!USE_MOCK_API) {
      const data = await apiFetch<RawAssessment>(
        `/api/submissions/${submissionId}/assess`,
        {
          method: "POST",
          body: JSON.stringify(payload),
        }
      );
      return normalizeAssessment(data, criteria);
    }

    await delay(650);
    const store = readMock();
    const challengeIndex = store.findIndex((item) =>
      item.submissions.some((s) => s.id === submissionId)
    );
    if (challengeIndex === -1) {
      throw new ApiClientError(
        "SUBMISSION_NOT_FOUND",
        "Kiriman tidak ditemukan.",
        404
      );
    }

    const challenge = store[challengeIndex];
    const submission = challenge.submissions.find((s) => s.id === submissionId)!;
    if (submission.assessment) {
      throw new ApiClientError(
        "ALREADY_ASSESSED",
        "Kiriman ini sudah dinilai dan tidak dapat dinilai ulang.",
        409
      );
    }

    const stageCriteria = challenge.stage.criteria;
    const isComplete =
      payload.scores.length === stageCriteria.length &&
      stageCriteria.every(
        (c) => payload.scores.filter((s) => s.criterionId === c.id).length === 1
      );
    if (!isComplete) {
      throw new ApiClientError(
        "INCOMPLETE_SCORES",
        "Semua kriteria harus dinilai tepat satu kali.",
        400
      );
    }

    const scores: AssessmentScoreResult[] = stageCriteria.map((c) => {
      const given = payload.scores.find((s) => s.criterionId === c.id)!.score;
      return {
        criterionId: c.id,
        score: given,
        criterionName: c.name,
        weight: c.weight,
        weightedScore: roundHalfUp((given / 5) * c.weight),
      };
    });
    const finalScore = roundHalfUp(
      stageCriteria.reduce((sum, c) => {
        const given = payload.scores.find((s) => s.criterionId === c.id)!.score;
        return sum + (given / 5) * c.weight;
      }, 0)
    );

    const assessment: AssessmentResult = {
      id: makeId("asm"),
      submissionId,
      recruiterId: MOCK_RECRUITER_ID,
      finalScore,
      scores,
      assessedAt: new Date().toISOString(),
    };

    store[challengeIndex] = {
      ...challenge,
      submissions: challenge.submissions.map((s) =>
        s.id === submissionId
          ? { ...s, assessmentStatus: "ASSESSED", assessment }
          : s
      ),
    };
    writeMock(store);
    return assessment;
  },
};
