import type { ApiResponse } from "@/types/api";
import type { LoginPayload, RegisterPayload, User } from "@/types/auth";
import type {
  ApplicationStatus,
  CandidateApplication,
  CandidateChallengeDetail,
  CandidateChallengeListItem,
  CandidateSubmission,
  SubmitWorkPayload,
} from "@/types/challenge";

export class ApiClientError extends Error {
  readonly code: string;
  readonly status: number;

  constructor(code: string, message: string, status = 400) {
    super(message);
    this.name = "ApiClientError";
    this.code = code;
    this.status = status;
  }
}

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL ?? "";
export const USE_MOCK_API = process.env.NEXT_PUBLIC_USE_MOCK_API === "true";

/**
 * Wrapper Fetch API internal (/api/...) dengan credentials: "include"
 * agar HttpOnly cookie JWT (proofhire_token) otomatis dikirim oleh browser.
 */
export async function apiFetch<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const headers = new Headers(options.headers);
  if (options.body && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers,
    credentials: "include",
  });

  let payload: ApiResponse<T> | null = null;
  try {
    payload = (await response.json()) as ApiResponse<T>;
  } catch {
    throw new ApiClientError(
      "INVALID_RESPONSE",
      "Respons server tidak valid. Silakan coba lagi.",
      response.status
    );
  }

  if (!response.ok || !payload.success) {
    const errorCode =
      payload && !payload.success ? payload.error.code : "REQUEST_FAILED";
    const errorMessage =
      payload && !payload.success
        ? payload.error.message
        : "Terjadi kesalahan pada permintaan. Silakan coba lagi.";
    throw new ApiClientError(errorCode, errorMessage, response.status);
  }

  return payload.data;
}

// ---------------------------------------------------------------------------
// Backend API DTOs for Candidate Challenges
// ---------------------------------------------------------------------------
interface BackendChallengeListItem {
  id: string;
  title: string;
  position: string;
  description: string;
  recruiterName: string;
  applicationStatus: ApplicationStatus;
}

interface BackendChallengeDetail {
  id: string;
  title: string;
  position: string;
  description: string;
  recruiterName: string;
  stage?: {
    id: string;
    stageNumber: number;
    instructions: string;
  } | null;
  applicationStatus: ApplicationStatus;
  application: {
    id: string;
    appliedAt: string;
    submission: {
      id: string;
      applicationId: string;
      stageId: string;
      repositoryUrl: string;
      summary: string;
      submittedAt: string;
    } | null;
  } | null;
}

interface BackendApplyResponse {
  id: string;
  challengeId: string;
  candidateId: string;
  status: ApplicationStatus;
  appliedAt: string;
}

// ---------------------------------------------------------------------------
// Mock Store (aktif hanya jika NEXT_PUBLIC_USE_MOCK_API=true)
// ---------------------------------------------------------------------------
const MOCK_SESSION_KEY = "proofhire_mock_session_user";
const MOCK_CHALLENGES_KEY = "proofhire_mock_candidate_challenges_v3";

const MOCK_USERS: Array<User & { password: string }> = [
  {
    id: "usr-cand-1",
    name: "Caca Pratama",
    email: "caca@contoh.com",
    password: "password123",
    role: "CANDIDATE",
  },
  {
    id: "usr-rec-1",
    name: "Dian Kusuma",
    email: "dian@contoh.com",
    password: "password123",
    role: "RECRUITER",
  },
];

const INITIAL_MOCK_CHALLENGES: CandidateChallengeDetail[] = [
  {
    id: "chl-1",
    title: "Landing Page Responsif untuk Produk Fiktif",
    position: "Frontend Developer",
    description:
      "Bangun landing page dari brief desain yang diberikan. Fokus pada struktur HTML, responsivitas, dan kerapian komponen.",
    recruiterName: "Dian Kusuma",
    instructions:
      "Bangun landing page responsif menggunakan HTML, CSS, dan JavaScript dengan fokus pada struktur markup, responsivitas, dan kerapian komponen. Kumpulkan tautan repository GitHub beserta ringkasan keputusan desainmu.",
    stageNumber: 1,
    applicationStatus: "APPLIED",
    application: {
      id: "app-1",
      status: "APPLIED",
      appliedAt: "2026-12-17T08:00:00.000Z",
      submission: null,
    },
  },
  {
    id: "chl-2",
    title: "REST API Manajemen Tugas",
    position: "Backend Developer",
    description:
      "Rancang endpoint CRUD tugas dengan autentikasi JWT, validasi masukan, dan dokumentasi singkat penggunaan API.",
    recruiterName: "Dian Kusuma",
    instructions:
      "Rancang REST API manajemen tugas dengan endpoint register, login, dan CRUD tugas menggunakan autentikasi JWT. Sertakan validasi masukan serta README singkat cara menjalankan dan menggunakan API.",
    stageNumber: 1,
    applicationStatus: "SUBMITTED",
    application: {
      id: "app-2",
      status: "SUBMITTED",
      appliedAt: "2026-12-16T09:15:00.000Z",
      submission: {
        id: "sub-2",
        repositoryUrl: "https://github.com/caca/task-api-proofhire",
        summary:
          "Saya membangun REST API menggunakan Node.js dan Express dengan autentikasi JWT serta validasi payload di setiap endpoint.",
        submittedAt: "2026-12-16T14:30:00.000Z",
      },
    },
  },
  {
    id: "chl-3",
    title: "Redesain Aplikasi Kasir untuk UMKM",
    position: "UI/UX Designer",
    description:
      "Susun alur dan antarmuka kasir yang mudah dipakai, lengkap dengan alasan keputusan desain pada ringkasan.",
    recruiterName: "Dian Kusuma",
    instructions:
      "Susun alur dan antarmuka kasir UMKM yang mudah dipakai (pilih produk, keranjang, dan struk) dalam bentuk prototipe interaktif atau web sederhana, lalu jelaskan alasan keputusan desainmu pada ringkasan karya.",
    stageNumber: 1,
    applicationStatus: "NOT_APPLIED",
    application: null,
  },
];

function delay(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function getMockSessionUser(): User | null {
  if (typeof window === "undefined") return null;
  const raw = window.sessionStorage.getItem(MOCK_SESSION_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as User;
  } catch {
    return null;
  }
}

function setMockSessionUser(user: User | null) {
  if (typeof window === "undefined") return;
  if (!user) {
    window.sessionStorage.removeItem(MOCK_SESSION_KEY);
    return;
  }
  window.sessionStorage.setItem(MOCK_SESSION_KEY, JSON.stringify(user));
}

function getMockChallenges(): CandidateChallengeDetail[] {
  if (typeof window === "undefined") return INITIAL_MOCK_CHALLENGES;
  const raw = window.sessionStorage.getItem(MOCK_CHALLENGES_KEY);
  if (!raw) {
    window.sessionStorage.setItem(
      MOCK_CHALLENGES_KEY,
      JSON.stringify(INITIAL_MOCK_CHALLENGES)
    );
    return INITIAL_MOCK_CHALLENGES;
  }
  try {
    return JSON.parse(raw) as CandidateChallengeDetail[];
  } catch {
    return INITIAL_MOCK_CHALLENGES;
  }
}

function saveMockChallenges(challenges: CandidateChallengeDetail[]) {
  if (typeof window === "undefined") return;
  window.sessionStorage.setItem(MOCK_CHALLENGES_KEY, JSON.stringify(challenges));
}

export const authApi = {
  async register(payload: RegisterPayload): Promise<User> {
    if (!USE_MOCK_API) {
      await apiFetch<User>("/api/auth/register", {
        method: "POST",
        body: JSON.stringify(payload),
      });
      // Backend /api/auth/register tidak mengeset cookie; login otomatis agar sesi aktif.
      return apiFetch<User>("/api/auth/login", {
        method: "POST",
        body: JSON.stringify({
          email: payload.email,
          password: payload.password,
        }),
      });
    }

    await delay(500);
    const normalizedEmail = payload.email.trim().toLowerCase();
    const exists = MOCK_USERS.some(
      (u) => u.email.toLowerCase() === normalizedEmail
    );
    if (exists) {
      throw new ApiClientError(
        "EMAIL_ALREADY_EXISTS",
        "Email sudah terdaftar. Gunakan email lain atau masuk.",
        409
      );
    }

    const newUser: User = {
      id: `usr-${Date.now()}`,
      name: payload.name.trim(),
      email: normalizedEmail,
      role: payload.role,
    };
    MOCK_USERS.push({ ...newUser, password: payload.password });
    setMockSessionUser(newUser);
    return newUser;
  },

  async login(payload: LoginPayload): Promise<User> {
    if (!USE_MOCK_API) {
      return apiFetch<User>("/api/auth/login", {
        method: "POST",
        body: JSON.stringify(payload),
      });
    }

    await delay(500);
    const normalizedEmail = payload.email.trim().toLowerCase();
    const matched = MOCK_USERS.find(
      (u) =>
        u.email.toLowerCase() === normalizedEmail &&
        u.password === payload.password
    );
    if (!matched) {
      throw new ApiClientError(
        "INVALID_CREDENTIALS",
        "Email atau password salah. Periksa lagi lalu coba masuk kembali.",
        401
      );
    }

    const user: User = {
      id: matched.id,
      name: matched.name,
      email: matched.email,
      role: matched.role,
    };
    setMockSessionUser(user);
    return user;
  },

  async me(): Promise<User> {
    if (!USE_MOCK_API) {
      return apiFetch<User>("/api/auth/me", { method: "GET" });
    }

    await delay(250);
    const user = getMockSessionUser();
    if (!user) {
      throw new ApiClientError(
        "UNAUTHORIZED",
        "Sesi tidak ditemukan. Silakan masuk terlebih dahulu.",
        401
      );
    }
    return user;
  },

  async logout(): Promise<void> {
    if (!USE_MOCK_API) {
      await apiFetch<null>("/api/auth/logout", { method: "POST" });
      return;
    }

    await delay(200);
    setMockSessionUser(null);
  },
};

export const candidateApi = {
  async listChallenges(): Promise<CandidateChallengeListItem[]> {
    if (!USE_MOCK_API) {
      const rows = await apiFetch<BackendChallengeListItem[]>(
        "/api/challenges",
        { method: "GET" }
      );
      return rows.map((row) => ({
        id: row.id,
        title: row.title,
        position: row.position,
        description: row.description,
        recruiterName: row.recruiterName,
        applicationStatus: row.applicationStatus,
      }));
    }

    await delay(300);
    return getMockChallenges().map((c) => ({
      id: c.id,
      title: c.title,
      position: c.position,
      description: c.description,
      recruiterName: c.recruiterName,
      applicationStatus: c.applicationStatus,
    }));
  },

  async getChallenge(id: string): Promise<CandidateChallengeDetail> {
    if (!USE_MOCK_API) {
      const detail = await apiFetch<BackendChallengeDetail>(
        `/api/challenges/${id}`,
        { method: "GET" }
      );
      return {
        id: detail.id,
        title: detail.title,
        position: detail.position,
        description: detail.description,
        recruiterName: detail.recruiterName,
        instructions: detail.stage?.instructions || detail.description,
        stageNumber: detail.stage?.stageNumber ?? 1,
        applicationStatus: detail.applicationStatus,
        application: detail.application
          ? {
              id: detail.application.id,
              status: detail.applicationStatus,
              appliedAt: detail.application.appliedAt,
              submission: detail.application.submission,
            }
          : null,
      };
    }

    await delay(250);
    const found = getMockChallenges().find((c) => c.id === id);
    if (!found) {
      throw new ApiClientError(
        "CHALLENGE_NOT_FOUND",
        "Tantangan tidak ditemukan.",
        404
      );
    }
    return found;
  },

  async apply(challengeId: string): Promise<CandidateApplication> {
    if (!USE_MOCK_API) {
      const res = await apiFetch<BackendApplyResponse>(
        `/api/challenges/${challengeId}/apply`,
        {
          method: "POST",
        }
      );
      return {
        id: res.id,
        status: res.status,
        appliedAt: res.appliedAt,
        submission: null,
      };
    }

    await delay(450);
    const challenges = getMockChallenges();
    const index = challenges.findIndex((c) => c.id === challengeId);
    if (index === -1) {
      throw new ApiClientError(
        "CHALLENGE_NOT_FOUND",
        "Tantangan tidak ditemukan.",
        404
      );
    }

    if (challenges[index].application) {
      throw new ApiClientError(
        "ALREADY_APPLIED",
        "Anda sudah melamar pada tantangan ini.",
        409
      );
    }

    const application: CandidateApplication = {
      id: `app-${Date.now()}`,
      status: "APPLIED",
      appliedAt: new Date().toISOString(),
      submission: null,
    };

    challenges[index] = {
      ...challenges[index],
      applicationStatus: "APPLIED",
      application,
    };
    saveMockChallenges(challenges);
    return application;
  },

  async submitWork(
    applicationId: string,
    payload: SubmitWorkPayload
  ): Promise<CandidateSubmission> {
    if (!USE_MOCK_API) {
      return apiFetch<CandidateSubmission>(
        `/api/applications/${applicationId}/submit`,
        {
          method: "POST",
          body: JSON.stringify(payload),
        }
      );
    }

    await delay(550);
    const trimmedUrl = payload.repositoryUrl.trim();
    const trimmedSummary = payload.summary.trim();

    if (!trimmedUrl.startsWith("https://") && !trimmedUrl.startsWith("http://")) {
      throw new ApiClientError(
        "VALIDATION_ERROR",
        "URL repositori harus menggunakan format HTTP/HTTPS yang valid.",
        400
      );
    }

    if (trimmedSummary.length < 1 || trimmedSummary.length > 1000) {
      throw new ApiClientError(
        "VALIDATION_ERROR",
        "Ringkasan wajib diisi (1–1000 karakter).",
        400
      );
    }

    const challenges = getMockChallenges();
    const index = challenges.findIndex(
      (c) => c.application?.id === applicationId
    );
    if (index === -1 || !challenges[index].application) {
      throw new ApiClientError(
        "APPLICATION_NOT_FOUND",
        "Lamaran tidak ditemukan.",
        404
      );
    }

    const submission: CandidateSubmission = {
      id: `sub-${Date.now()}`,
      repositoryUrl: trimmedUrl,
      summary: trimmedSummary,
      submittedAt: new Date().toISOString(),
    };

    challenges[index] = {
      ...challenges[index],
      applicationStatus: "SUBMITTED",
      application: {
        ...challenges[index].application,
        status: "SUBMITTED",
        submission,
      },
    };
    saveMockChallenges(challenges);
    return submission;
  },
};
