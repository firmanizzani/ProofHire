import type {
  ApplicationSummaryDetail,
  AiSummaryData,
  RecruiterChallengeItem,
  StageSubmissionItem,
} from "@/types/recruiter-m2";

// [ASUMSI] Set NEXT_PUBLIC_USE_MOCK_API=false saat endpoint backend M2 siap.
const USE_MOCK = process.env.NEXT_PUBLIC_USE_MOCK_API !== "false";

interface ApiResponse<T> {
  success: boolean;
  message?: string;
  data?: T;
  error?: { code: string; message: string };
}

async function requestJson<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    ...options,
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      ...(options?.headers ?? {}),
    },
  });
  const json = (await res.json()) as ApiResponse<T>;
  if (!res.ok || !json.success || json.data === undefined) {
    throw new Error(json.error?.message ?? "Permintaan gagal diproses.");
  }
  return json.data;
}

const delay = (ms: number) => new Promise((r) => setTimeout(r, ms));

// Data mock sederhana untuk pengembangan UI Frontend 2 sebelum backend M2 siap
const mockChallenges: RecruiterChallengeItem[] = [
  {
    id: "chl-m2-1",
    title: "REST API Layanan Antrean Klinik",
    position: "Backend Developer",
    stages: [
      {
        id: "stg-1",
        stageNumber: 1,
        name: "Tahap 1 · Penyaringan",
        passingThreshold: 70,
        criteria: [
          { id: "cr-1", name: "Fungsionalitas Endpoint", weight: 40, minScore: 3 },
          { id: "cr-2", name: "Struktur & Kebersihan Kode", weight: 35, minScore: 3 },
          { id: "cr-3", name: "Dokumentasi README", weight: 25, minScore: 2 },
        ],
        submissions: [
          {
            submissionId: "sub-101",
            applicationId: "app-201",
            candidateName: "Caca Pratama",
            candidateEmail: "caca@contoh.com",
            repositoryUrl: "https://github.com/caca/klinik-antrean-api",
            summary:
              "Membangun REST API antrean klinik menggunakan Next.js Route Handlers, Prisma, dan validasi Zod untuk setiap endpoint.",
            readmeExcerpt:
              "Stack: Next.js, TypeScript, Prisma, PostgreSQL. Fitur: buat antrean, panggil pasien berikutnya, dan riwayat status.",
            submittedAt: "2026-12-23T09:30:00.000Z",
            stageStatus: "MENUNGGU_PENILAIAN",
            aiSummary: {
              status: "IDLE",
              stack: [],
              claimedFeatures: [],
              itemsToVerify: [],
            },
            assessment: null,
          },
          {
            submissionId: "sub-102",
            applicationId: "app-202",
            candidateName: "Dimas Wijaya",
            candidateEmail: "dimas@contoh.com",
            repositoryUrl: "https://github.com/dimas/antrean-service",
            summary:
              "Implementasi REST API antrean dengan Express dan PostgreSQL. Fokus pada penanganan race condition nomor antrean.",
            readmeExcerpt:
              "Menggunakan Express + pg. Tersedia endpoint POST /queues dan PATCH /queues/:id/next.",
            submittedAt: "2026-12-22T15:10:00.000Z",
            stageStatus: "DINILAI",
            aiSummary: {
              status: "READY",
              stack: ["Express", "PostgreSQL", "TypeScript"],
              claimedFeatures: [
                "Pembuatan nomor antrean otomatis per poli",
                "Penguncian transaksi untuk mencegah nomor ganda",
              ],
              itemsToVerify: [
                "Cek apakah validasi input sudah menangani ID tidak valid",
              ],
              generatedAt: "2026-12-22T16:00:00.000Z",
            },
            assessment: {
              finalScore: 84.0,
              decision: "LOLOS",
              feedback:
                "Struktur kode rapi dan penanganan transaksi antrean sudah baik. Dokumentasi bisa ditambah contoh respons error.",
              scores: [
                { criterionId: "cr-1", score: 4 },
                { criterionId: "cr-2", score: 5 },
                { criterionId: "cr-3", score: 4 },
              ],
            },
          },
        ],
      },
      {
        id: "stg-2",
        stageNumber: 2,
        name: "Tahap 2 · Teknis",
        passingThreshold: 75,
        criteria: [
          { id: "cr-4", name: "Desain Database & Migrasi", weight: 50, minScore: 3 },
          { id: "cr-5", name: "Unit Test & Error Handling", weight: 50, minScore: 3 },
        ],
        submissions: [
          {
            submissionId: "sub-201",
            applicationId: "app-202",
            candidateName: "Dimas Wijaya",
            candidateEmail: "dimas@contoh.com",
            repositoryUrl: "https://github.com/dimas/antrean-service-v2",
            summary:
              "Menambahkan migrasi skema multi-loket dan unit test untuk perhitungan antrean prioritas.",
            readmeExcerpt: "Menambahkan Vitest untuk skenario uji antrean dan rollback.",
            submittedAt: "2026-12-23T11:00:00.000Z",
            stageStatus: "DINILAI",
            aiSummary: {
              status: "FALLBACK",
              stack: [],
              claimedFeatures: [],
              itemsToVerify: [],
              fallbackReason: "Ringkasan AI gagal dibuat (timeout 8 detik).",
              rawText:
                "Menambahkan migrasi skema multi-loket dan unit test untuk perhitungan antrean prioritas. Menggunakan Vitest.",
            },
            assessment: {
              finalScore: 50.0,
              decision: "GUGUR",
              feedback:
                "Migrasi sudah berjalan, namun unit test error handling belum mencakup kasus gagal transaksi.",
              scores: [
                { criterionId: "cr-4", score: 3 },
                { criterionId: "cr-5", score: 2 },
              ],
            },
          },
        ],
      },
    ],
  },
];

const mockApplicationDetails: Record<string, ApplicationSummaryDetail> = {
  "app-202": {
    applicationId: "app-202",
    candidateName: "Dimas Wijaya",
    candidateEmail: "dimas@contoh.com",
    challengeTitle: "REST API Layanan Antrean Klinik",
    position: "Backend Developer",
    status: "GUGUR",
    activeStageName: "Tahap 2 · Teknis",
    stages: [
      {
        stageId: "stg-1",
        stageNumber: 1,
        stageName: "Tahap 1 · Penyaringan",
        status: "DINILAI",
        finalScore: 84.0,
        passingThreshold: 70,
        decision: "LOLOS",
        feedback:
          "Struktur kode rapi dan penanganan transaksi antrean sudah baik.",
        criteriaScores: [
          { criterionName: "Fungsionalitas Endpoint", weight: 40, minScore: 3, score: 4 },
          { criterionName: "Struktur & Kebersihan Kode", weight: 35, minScore: 3, score: 5 },
          { criterionName: "Dokumentasi README", weight: 25, minScore: 2, score: 4 },
        ],
      },
      {
        stageId: "stg-2",
        stageNumber: 2,
        stageName: "Tahap 2 · Teknis",
        status: "DINILAI",
        finalScore: 50.0,
        passingThreshold: 75,
        decision: "GUGUR",
        feedback:
          "Migrasi sudah berjalan, namun unit test error handling belum mencakup kasus gagal transaksi.",
        criteriaScores: [
          { criterionName: "Desain Database & Migrasi", weight: 50, minScore: 3, score: 3 },
          { criterionName: "Unit Test & Error Handling", weight: 50, minScore: 3, score: 2 },
        ],
      },
    ],
    auditLogs: [
      {
        id: "log-1",
        actorName: "Sistem",
        actorType: "SISTEM",
        action: "Evaluasi Tahap 1",
        statusBefore: "BERJALAN",
        statusAfter: "BERJALAN",
        stageFrom: "Tahap 1 · Penyaringan",
        stageTo: "Tahap 2 · Teknis",
        reason: "Skor 84.0 >= ambang 70.",
        createdAt: "2026-12-22T17:00:00.000Z",
      },
      {
        id: "log-2",
        actorName: "Sistem",
        actorType: "SISTEM",
        action: "Evaluasi Tahap 2",
        statusBefore: "BERJALAN",
        statusAfter: "GUGUR",
        stageFrom: "Tahap 2 · Teknis",
        stageTo: "Tahap 2 · Teknis",
        reason: "Skor 50.0 < ambang 75 & nilai Unit Test < 3.",
        createdAt: "2026-12-23T13:15:00.000Z",
      },
    ],
  },
  "app-201": {
    applicationId: "app-201",
    candidateName: "Caca Pratama",
    candidateEmail: "caca@contoh.com",
    challengeTitle: "REST API Layanan Antrean Klinik",
    position: "Backend Developer",
    status: "BERJALAN",
    activeStageName: "Tahap 1 · Penyaringan",
    stages: [
      {
        stageId: "stg-1",
        stageNumber: 1,
        stageName: "Tahap 1 · Penyaringan",
        status: "MENUNGGU_PENILAIAN",
        finalScore: null,
        passingThreshold: 70,
        decision: null,
        feedback: null,
        criteriaScores: [],
      },
      {
        stageId: "stg-2",
        stageNumber: 2,
        stageName: "Tahap 2 · Teknis",
        status: "BELUM_KIRIM",
        finalScore: null,
        passingThreshold: 75,
        decision: null,
        feedback: null,
        criteriaScores: [],
      },
    ],
    auditLogs: [
      {
        id: "log-10",
        actorName: "Sistem",
        actorType: "SISTEM",
        action: "Lamaran dibuat",
        statusBefore: null,
        statusAfter: "BERJALAN",
        stageFrom: null,
        stageTo: "Tahap 1 · Penyaringan",
        reason: "Kandidat melamar tantangan.",
        createdAt: "2026-12-23T08:00:00.000Z",
      },
    ],
  },
};

export const m2RecruiterApi = {
  async getChallengesWithStages(): Promise<RecruiterChallengeItem[]> {
    if (!USE_MOCK) {
      return requestJson<RecruiterChallengeItem[]>("/api/recruiter/assessments");
    }
    await delay(250);
    return structuredClone(mockChallenges);
  },

  async generateAiSummary(
    submissionId: string,
    simulateFail = false
  ): Promise<AiSummaryData> {
    if (!USE_MOCK) {
      return requestJson<AiSummaryData>(
        `/api/submissions/${submissionId}/ai-summary`,
        { method: "POST" }
      );
    }

    await delay(600);
    let targetSub: StageSubmissionItem | undefined;
    for (const c of mockChallenges) {
      for (const s of c.stages) {
        const found = s.submissions.find((sub) => sub.submissionId === submissionId);
        if (found) targetSub = found;
      }
    }

    const result: AiSummaryData = simulateFail
      ? {
          status: "FALLBACK",
          stack: [],
          claimedFeatures: [],
          itemsToVerify: [],
          fallbackReason:
            "Ringkasan AI tidak tersedia (timeout 8 detik). Menampilkan teks asli kandidat.",
          rawText: targetSub?.readmeExcerpt || targetSub?.summary || "",
        }
      : {
          status: "READY",
          stack: ["Next.js", "TypeScript", "Prisma", "PostgreSQL"],
          claimedFeatures: [
            "Validasi payload input menggunakan Zod",
            "Endpoint antrean & riwayat status tersimpan di database",
          ],
          itemsToVerify: [
            "Pastikan migration berjalan tanpa error di port pooler 6543",
            "Verifikasi penanganan error 400 dan 404 pada endpoint utama",
          ],
          generatedAt: new Date().toISOString(),
        };

    if (targetSub) {
      targetSub.aiSummary = result;
    }
    return result;
  },

  async submitAssessment(
    submissionId: string,
    payload: { scores: { criterionId: string; score: number }[]; feedback: string }
  ): Promise<{ finalScore: number; decision: "LOLOS" | "GUGUR" }> {
    if (!USE_MOCK) {
      return requestJson<{ finalScore: number; decision: "LOLOS" | "GUGUR" }>(
        `/api/submissions/${submissionId}/assess`,
        {
          method: "POST",
          body: JSON.stringify(payload),
        }
      );
    }

    await delay(450);
    if (!payload.feedback.trim()) {
      throw new Error("Umpan balik kualitatif wajib diisi.");
    }

    for (const c of mockChallenges) {
      for (const s of c.stages) {
        const sub = s.submissions.find((item) => item.submissionId === submissionId);
        if (sub) {
          // Simulasi respons skor akhir dari backend (pembulatan 1 desimal)
          let total = 0;
          let allMeetMin = true;
          for (const cr of s.criteria) {
            const found = payload.scores.find((sc) => sc.criterionId === cr.id);
            const val = found?.score ?? 1;
            total += (cr.weight * val) / 5;
            if (val < cr.minScore) allMeetMin = false;
          }
          const finalScore = Number(total.toFixed(1));
          const decision =
            finalScore >= s.passingThreshold && allMeetMin ? "LOLOS" : "GUGUR";

          sub.stageStatus = "DINILAI";
          sub.assessment = {
            finalScore,
            decision,
            feedback: payload.feedback.trim(),
            scores: payload.scores,
          };
          return { finalScore, decision };
        }
      }
    }

    throw new Error("Karya tidak ditemukan.");
  },

  async getApplicationSummary(
    applicationId: string
  ): Promise<ApplicationSummaryDetail> {
    if (!USE_MOCK) {
      return requestJson<ApplicationSummaryDetail>(
        `/api/applications/${applicationId}/summary`
      );
    }
    await delay(250);
    const data = mockApplicationDetails[applicationId];
    if (!data) {
      throw new Error("Data lamaran tidak ditemukan.");
    }
    return structuredClone(data);
  },

  async reactivateApplication(
    applicationId: string,
    reason: string
  ): Promise<ApplicationSummaryDetail> {
    if (!USE_MOCK) {
      return requestJson<ApplicationSummaryDetail>(
        `/api/applications/${applicationId}/reactivate`,
        {
          method: "POST",
          body: JSON.stringify({ reason }),
        }
      );
    }

    await delay(450);
    if (!reason.trim()) {
      throw new Error("Alasan reaktivasi wajib diisi.");
    }
    const detail = mockApplicationDetails[applicationId];
    if (!detail) {
      throw new Error("Data lamaran tidak ditemukan.");
    }
    if (detail.status !== "GUGUR") {
      throw new Error("Hanya lamaran berstatus GUGUR yang bisa diaktifkan kembali.");
    }

    detail.status = "BERJALAN";
    detail.auditLogs.unshift({
      id: `log-${Date.now()}`,
      actorName: "Dian Kusuma (Recruiter)",
      actorType: "RECRUITER",
      action: "Aktifkan kembali lamaran",
      statusBefore: "GUGUR",
      statusAfter: "BERJALAN",
      stageFrom: detail.activeStageName,
      stageTo: detail.activeStageName,
      reason: reason.trim(),
      createdAt: new Date().toISOString(),
    });

    return structuredClone(detail);
  },
};
