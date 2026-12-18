import React from "react";
import type { CandidateSubmission } from "@/types/challenge";
import { Chip } from "@/components/ui/Chip";
import { Button } from "@/components/ui/Button";

interface SubmissionSuccessCardProps {
  challengeTitle: string;
  submission: CandidateSubmission;
  onBackToList?: () => void;
}

function formatDateTime(iso: string) {
  try {
    return new Intl.DateTimeFormat("id-ID", {
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

export function SubmissionSuccessCard({
  challengeTitle,
  submission,
  onBackToList,
}: SubmissionSuccessCardProps) {
  return (
    <div className="flex flex-col gap-5">
      <div className="flex items-center gap-3.5">
        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-grass/15 text-xl font-bold text-grass-dark">
          ✓
        </div>
        <div>
          <h3 className="font-display text-2xl font-bold text-ink">
            Karya terkirim!
          </h3>
          <p className="text-sm text-muted">
            Karyamu sudah tersimpan dan menunggu penilaian recruiter.
          </p>
        </div>
      </div>

      <div className="flex flex-col gap-3 rounded-[20px] border border-border bg-surface p-5 text-sm">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-muted">Tantangan</span>
          <span className="font-semibold text-ink text-right">
            {challengeTitle}
          </span>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-muted">Repository</span>
          <a
            href={submission.repositoryUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="max-w-[280px] truncate font-semibold text-grass-dark hover:underline"
          >
            {submission.repositoryUrl}
          </a>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-muted">Dikirim</span>
          <span className="font-medium text-ink">
            {formatDateTime(submission.submittedAt)}
          </span>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-muted">Status</span>
          <Chip variant="cream">Menunggu penilaian</Chip>
        </div>
      </div>

      {onBackToList && (
        <div>
          <Button variant="secondary" onClick={onBackToList}>
            Kembali ke daftar tantangan
          </Button>
        </div>
      )}
    </div>
  );
}
