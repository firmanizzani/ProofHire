import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  createInteraction: vi.fn(),
  findSubmission: vi.fn(),
  saveSummary: vi.fn(),
  fetch: vi.fn(),
}));

vi.mock("server-only", () => ({}));
vi.mock("@google/genai", () => ({
  GoogleGenAI: class {
    interactions = { create: mocks.createInteraction };
  },
}));
vi.mock("@/repositories/ai-summary.repository", () => ({
  findSubmissionForSummary: mocks.findSubmission,
  saveAiSummary: mocks.saveSummary,
}));

import { fetchPublicReadme, parseGithubRepo } from "@/lib/github";
import {
  generateAiSummary,
  getAiSummary,
} from "@/services/ai-summary/ai-summary.service";
import type { AuthUser } from "@/types/api";

const owner: AuthUser = { id: "rec-1", email: "r@x.id", role: "RECRUITER" };
const content = {
  techStack: ["Go", "PostgreSQL"],
  claimedFeatures: ["Endpoint antrean"],
  verificationItems: ["8 unit test lulus"],
};
const generatedAt = new Date("2026-12-23T10:30:00Z");

function submission(overrides: Record<string, unknown> = {}) {
  return {
    id: "sub-1",
    repositoryUrl: "https://github.com/demo/clinic-api",
    summary: "Rancangan REST API",
    aiSummary: null,
    applicationStage: { application: { challenge: { recruiterId: "rec-1" } } },
    ...overrides,
  };
}

const httpError = (status: number) =>
  Object.assign(new Error(`HTTP ${status}`), { status });

beforeEach(() => {
  vi.resetAllMocks();
  vi.stubEnv("GEMINI_API_KEY", "test-key");
  vi.stubGlobal("fetch", mocks.fetch);
  vi.spyOn(console, "error").mockImplementation(() => {});

  mocks.findSubmission.mockResolvedValue(submission());
  mocks.fetch.mockImplementation(async () => new Response("# Clinic API"));
  mocks.createInteraction.mockResolvedValue({
    output_text: JSON.stringify(content),
  });
  mocks.saveSummary.mockImplementation(async (_id, saved) => ({
    ...saved,
    generatedAt,
  }));
});

describe("AI Summary", () => {
  it("TC-06: menyimpan dan mengembalikan ringkasan saat AI berhasil", async () => {
    const result = await generateAiSummary(owner, "sub-1", false);

    expect(mocks.saveSummary).toHaveBeenCalledWith("sub-1", content);
    expect(result).toEqual({
      status: "AVAILABLE",
      ...content,
      generatedAt: generatedAt.toISOString(),
    });
  });

  it("TC-13: memakai hasil tersimpan tanpa memanggil GitHub atau Gemini", async () => {
    mocks.findSubmission.mockResolvedValue(
      submission({ aiSummary: { ...content, generatedAt } })
    );

    expect((await generateAiSummary(owner, "sub-1", false)).status).toBe(
      "AVAILABLE"
    );
    expect((await getAiSummary(owner, "sub-1")).status).toBe("AVAILABLE");
    expect(mocks.fetch).not.toHaveBeenCalled();
    expect(mocks.createInteraction).not.toHaveBeenCalled();
  });

  it("TC-14: regenerate memproses ulang meskipun sudah ada hasil", async () => {
    mocks.findSubmission.mockResolvedValue(
      submission({ aiSummary: { ...content, generatedAt } })
    );
    await generateAiSummary(owner, "sub-1", true);

    expect(mocks.createInteraction).toHaveBeenCalledTimes(1);
    expect(mocks.saveSummary).toHaveBeenCalledTimes(1);
  });

  it("GET mengembalikan NOT_GENERATED tanpa memanggil Gemini", async () => {
    expect(await getAiSummary(owner, "sub-1")).toEqual({
      status: "NOT_GENERATED",
      originalSummary: "Rancangan REST API",
    });
    expect(mocks.createInteraction).not.toHaveBeenCalled();
  });

  it("TC-07: fallback setelah tepat satu retry bila Gemini terus gagal", async () => {
    mocks.createInteraction.mockRejectedValue(new Error("timeout"));

    expect(await generateAiSummary(owner, "sub-1", false)).toEqual({
      status: "UNAVAILABLE",
      reason: "AI_FAILED",
      originalSummary: "Rancangan REST API",
      canRetry: true,
    });
    expect(mocks.createInteraction).toHaveBeenCalledTimes(2);
    expect(mocks.saveSummary).not.toHaveBeenCalled();
  });

  it("berhasil bila percobaan kedua sukses", async () => {
    mocks.createInteraction.mockRejectedValueOnce(httpError(503));
    expect((await generateAiSummary(owner, "sub-1", false)).status).toBe(
      "AVAILABLE"
    );
  });

  it("tidak mengulang error permanen seperti API key salah", async () => {
    mocks.createInteraction.mockRejectedValue(httpError(403));
    await generateAiSummary(owner, "sub-1", false);
    expect(mocks.createInteraction).toHaveBeenCalledTimes(1);
  });

  it.each([
    ["bukan JSON", "maaf, tidak bisa"],
    ["struktur salah", JSON.stringify({ techStack: "Go" })],
    ["kosong", undefined],
  ])("tidak menyimpan keluaran AI yang %s", async (_label, output) => {
    mocks.createInteraction.mockResolvedValue({ output_text: output });
    expect((await generateAiSummary(owner, "sub-1", false)).status).toBe(
      "UNAVAILABLE"
    );
    expect(mocks.saveSummary).not.toHaveBeenCalled();
  });

  it("fallback tanpa memanggil Gemini bila README tidak ada", async () => {
    mocks.fetch.mockImplementation(
      async () => new Response("", { status: 404 })
    );
    expect(await generateAiSummary(owner, "sub-1", false)).toMatchObject({
      status: "UNAVAILABLE",
      reason: "README_NOT_FOUND",
    });
    expect(mocks.createInteraction).not.toHaveBeenCalled();
  });

  it("fallback bila GEMINI_API_KEY belum diset", async () => {
    vi.stubEnv("GEMINI_API_KEY", "");
    expect((await generateAiSummary(owner, "sub-1", false)).status).toBe(
      "UNAVAILABLE"
    );
  });

  it("TC-11: menolak recruiter lain dan candidate", async () => {
    const others: AuthUser[] = [
      { ...owner, id: "rec-2" },
      { ...owner, role: "CANDIDATE" },
    ];
    for (const user of others) {
      await expect(getAiSummary(user, "sub-1")).rejects.toMatchObject({
        status: 403,
      });
      await expect(
        generateAiSummary(user, "sub-1", true)
      ).rejects.toMatchObject({ status: 403 });
    }
    expect(mocks.fetch).not.toHaveBeenCalled();
  });
});

describe("README publik", () => {
  it.each([
    "https://github.com/demo/clinic-api",
    "https://github.com/demo/clinic-api.git",
    "https://www.github.com/demo/clinic-api/tree/main/src",
  ])("mengenali %s", (url) => {
    expect(parseGithubRepo(url)).toEqual({ owner: "demo", repo: "clinic-api" });
  });

  it.each([
    "https://gitlab.com/demo/clinic-api",
    "https://github.com.evil.test/demo/clinic-api",
    "https://github.com@evil.test/demo/clinic-api",
    "https://github.com/demo",
    "https://github.com/demo/..%2f..%2fetc",
    "http://169.254.169.254/latest/meta-data",
    "bukan-url",
  ])("menolak %s", (url) => {
    expect(parseGithubRepo(url)).toBeNull();
  });

  it("mencoba variasi nama berkas dan membatasi ukuran", async () => {
    mocks.fetch
      .mockResolvedValueOnce(new Response("", { status: 404 }))
      .mockResolvedValueOnce(new Response("a".repeat(200_000)));
    const result = await fetchPublicReadme({ owner: "demo", repo: "api" });

    expect(mocks.fetch.mock.calls.map(([url]) => url)).toEqual([
      "https://raw.githubusercontent.com/demo/api/HEAD/README.md",
      "https://raw.githubusercontent.com/demo/api/HEAD/readme.md",
    ]);
    expect(result.ok && result.content.length).toBe(64 * 1024);
  });

  it("menandai kegagalan jaringan", async () => {
    mocks.fetch.mockRejectedValue(new Error("network"));
    expect(await fetchPublicReadme({ owner: "demo", repo: "api" })).toEqual({
      ok: false,
      reason: "README_FETCH_FAILED",
    });
  });
});
