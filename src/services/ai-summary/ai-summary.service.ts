import "server-only";
import { summarizeWork } from "@/lib/gemini";
import { fetchPublicReadme, parseGithubRepo } from "@/lib/github";
import {
  findSubmissionForSummary,
  saveAiSummary,
} from "@/repositories/ai-summary.repository";
import {
  AiSummaryAvailable,
  AiSummaryNotGenerated,
  AiSummaryUnavailable,
  AiSummaryUnavailableReason,
  AppError,
  AuthUser,
} from "@/types/api";
import type { AiSummaryContent } from "@/validations/ai-summary";

async function getOwnedSubmission(user: AuthUser, submissionId: string) {
  const submission = await findSubmissionForSummary(submissionId);
  if (!submission) {
    throw new AppError(
      "SUBMISSION_NOT_FOUND",
      "Kiriman karya tidak ditemukan.",
      404
    );
  }

  const { recruiterId } = submission.applicationStage.application.challenge;
  if (user.role !== "RECRUITER" || recruiterId !== user.id) {
    throw new AppError(
      "FORBIDDEN",
      "Anda tidak memiliki akses ke ringkasan karya ini.",
      403
    );
  }
  return submission;
}

function presentSummary(row: {
  techStack: unknown;
  claimedFeatures: unknown;
  verificationItems: unknown;
  generatedAt: Date;
}): AiSummaryAvailable {
  // Kolom JSON hanya ditulis lewat saveAiSummary setelah lolos validasi Zod.
  const content = row as AiSummaryContent;
  return {
    status: "AVAILABLE",
    techStack: content.techStack,
    claimedFeatures: content.claimedFeatures,
    verificationItems: content.verificationItems,
    generatedAt: row.generatedAt.toISOString(),
  };
}

function unavailable(
  reason: AiSummaryUnavailableReason,
  originalSummary: string
): AiSummaryUnavailable {
  return {
    status: "UNAVAILABLE",
    reason,
    originalSummary,
    // URL kiriman tidak dapat diubah, jadi mencoba ulang tidak akan membantu.
    canRetry: reason !== "INVALID_REPOSITORY_URL",
  };
}

/** Hanya membaca hasil tersimpan; tidak pernah memanggil Gemini. */
export async function getAiSummary(
  user: AuthUser,
  submissionId: string
): Promise<AiSummaryAvailable | AiSummaryNotGenerated> {
  const submission = await getOwnedSubmission(user, submissionId);
  return submission.aiSummary
    ? presentSummary(submission.aiSummary)
    : { status: "NOT_GENERATED", originalSummary: submission.summary };
}

/**
 * Kegagalan README/Gemini dikembalikan sebagai UNAVAILABLE, bukan error, dan
 * tidak pernah menghapus ringkasan yang sudah tersimpan.
 */
export async function generateAiSummary(
  user: AuthUser,
  submissionId: string,
  regenerate: boolean
): Promise<AiSummaryAvailable | AiSummaryUnavailable> {
  const submission = await getOwnedSubmission(user, submissionId);
  if (submission.aiSummary && !regenerate) {
    return presentSummary(submission.aiSummary);
  }

  const repo = parseGithubRepo(submission.repositoryUrl);
  if (!repo) return unavailable("INVALID_REPOSITORY_URL", submission.summary);

  const readme = await fetchPublicReadme(repo);
  if (!readme.ok) return unavailable(readme.reason, submission.summary);

  let content: AiSummaryContent;
  try {
    content = await summarizeWork({
      readme: readme.content,
      candidateSummary: submission.summary,
    });
  } catch (error) {
    console.error(
      "[AI Summary] Gemini gagal:",
      error instanceof Error ? `${error.name}: ${error.message}` : "unknown"
    );
    return unavailable("AI_FAILED", submission.summary);
  }

  return presentSummary(await saveAiSummary(submission.id, content));
}
