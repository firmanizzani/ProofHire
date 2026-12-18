import React from "react";
import { formatDateTime, formatScore } from "@/lib/format";
import type { RecruiterSubmission } from "@/types/recruiter";
import { Chip } from "@/components/ui/Chip";

interface SubmissionListItemProps {
  submission: RecruiterSubmission;
  isSelected: boolean;
  onSelect: (id: string) => void;
}

export function SubmissionListItem({
  submission,
  isSelected,
  onSelect,
}: SubmissionListItemProps) {
  const assessed = submission.assessmentStatus === "ASSESSED";

  return (
    <button
      type="button"
      onClick={() => onSelect(submission.id)}
      aria-pressed={isSelected}
      className={`w-full cursor-pointer rounded-[22px] border-[1.5px] p-5 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-grass-dark ${
        isSelected
          ? "border-grass bg-grass/15"
          : "border-border bg-card hover:bg-cream/40"
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <span className="text-base font-bold text-ink">
          {submission.candidate.name}
        </span>
        {assessed && submission.assessment ? (
          <Chip variant="grass">
            Dinilai · {formatScore(submission.assessment.finalScore)}/100
          </Chip>
        ) : (
          <Chip variant="amber">Menunggu penilaian</Chip>
        )}
      </div>
      <p className="mt-2 text-xs text-muted">
        Dikirim {formatDateTime(submission.submittedAt)}
      </p>
    </button>
  );
}
