"use client";

import React, { useState } from "react";
import type { StageProgressItem, SubmitWorkResponseData } from "@/types/api";
import type { CandidateProgress } from "@/types/candidate";
import { AlertBanner } from "@/components/ui/AlertBanner";
import { Card } from "@/components/ui/Card";
import { Chip } from "@/components/ui/Chip";
import { CheckIcon, CloseIcon, LockIcon } from "@/components/ui/Icons";
import { StageFeedback } from "@/components/candidate/StageFeedback";
import { SubmitWorkForm } from "@/components/candidate/SubmitWorkForm";

interface ProgressTrackerProps {
  progress: CandidateProgress;
  submittedAt?: { stageId: string; submittedAt: string } | null;
  justSubmitted: boolean;
  onSubmitted: (submission: SubmitWorkResponseData) => void;
}

const OVERALL = {
  BERJALAN: { label: "Berjalan", variant: "cream" },
  GUGUR: { label: "Gugur", variant: "danger" },
  DITERIMA: { label: "Diterima", variant: "grass" },
} as const;

const dateFormatter = new Intl.DateTimeFormat("id-ID", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "Asia/Jakarta",
});

function stageBadge(stage: StageProgressItem, isFailedApplication: boolean) {
  if (stage.isLocked) {
    return {
      label: isFailedApplication ? "Tidak dilanjutkan" : "Terkunci",
      variant: "neutral",
    } as const;
  }
  if (stage.outcome === "LULUS") {
    return { label: "Lolos", variant: "grass" } as const;
  }
  if (stage.outcome === "GUGUR") {
    return { label: "Tidak lolos", variant: "danger" } as const;
  }
  return {
    label:
      stage.status === "MENUNGGU_PENILAIAN"
        ? "Menunggu penilaian"
        : "Belum kirim karya",
    variant: "cream",
  } as const;
}

function StageMarker({ stage }: { stage: StageProgressItem }) {
  const base =
    "flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold";

  if (stage.isLocked) {
    return (
      <span className={`${base} border border-border bg-cream text-muted`}>
        <LockIcon size={14} />
      </span>
    );
  }
  if (stage.outcome === "LULUS") {
    return (
      <span className={`${base} bg-grass-dark text-card`}>
        <CheckIcon size={14} />
      </span>
    );
  }
  if (stage.outcome === "GUGUR") {
    return (
      <span
        className={`${base} border border-danger-border bg-danger-soft text-danger`}
      >
        <CloseIcon size={14} />
      </span>
    );
  }
  return (
    <span className={`${base} border border-border bg-surface text-grass-dark`}>
      {stage.stageNumber}
    </span>
  );
}

export function ProgressTracker({
  progress,
  submittedAt,
  justSubmitted,
  onSubmitted,
}: ProgressTrackerProps) {
  const [toggled, setToggled] = useState<Record<string, boolean>>({});
  const overall = OVERALL[progress.overallStatus];
  const formStage = progress.stages.find(
    (stage) =>
      progress.overallStatus === "BERJALAN" &&
      stage.id === progress.activeStageId &&
      stage.status === "BELUM_KIRIM"
  );
  const latestAssessed = progress.stages.findLast(
    (stage) => stage.feedback?.length
  );

  return (
    <Card>
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="font-display text-2xl font-bold text-ink">Progress</h3>
          <p className="text-[13px] text-muted">
            Tahap {progress.currentStage} dari {progress.totalStages}
          </p>
        </div>
        <Chip variant={overall.variant}>{overall.label}</Chip>
      </div>

      <ol className="mt-5">
        {progress.stages.map((stage, index) => {
          const badge = stageBadge(stage, progress.overallStatus === "GUGUR");
          const hasFeedback = Boolean(stage.feedback?.length);
          const isOpen =
            toggled[stage.id] ??
            (!formStage && stage.id === latestAssessed?.id);
          const isLast = index === progress.stages.length - 1;
          const isCurrentSubmission = submittedAt?.stageId === stage.id;

          return (
            <li key={stage.id} className="flex gap-3.5">
              <div className="flex flex-col items-center">
                <StageMarker stage={stage} />
                {!isLast && (
                  <span
                    aria-hidden="true"
                    className="my-1 w-0.5 flex-1 bg-border"
                  />
                )}
              </div>
              <div className={`min-w-0 flex-1 ${isLast ? "" : "pb-4"}`}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-[11px] text-muted">
                      Tahap {stage.stageNumber}
                    </p>
                    <p className="break-words text-sm font-semibold text-ink">
                      {stage.name}
                    </p>
                  </div>
                  <Chip variant={badge.variant}>{badge.label}</Chip>
                </div>

                {hasFeedback && (
                  <div className="mt-2 flex flex-col items-start gap-2">
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      onClick={() =>
                        setToggled((prev) => ({ ...prev, [stage.id]: !isOpen }))
                      }
                      className="cursor-pointer rounded text-xs font-semibold text-grass-dark hover:underline focus-visible:outline-2 focus-visible:outline-grass"
                    >
                      {isOpen ? "Sembunyikan feedback" : "Lihat feedback"}
                    </button>
                    {isOpen && (
                      <div className="w-full">
                        <StageFeedback items={stage.feedback ?? []} />
                      </div>
                    )}
                  </div>
                )}

                {stage.id === formStage?.id && (
                  <div className="mt-3">
                    <SubmitWorkForm
                      applicationId={progress.applicationId}
                      stageId={stage.id}
                      onSuccess={onSubmitted}
                    />
                  </div>
                )}

                {stage.status === "MENUNGGU_PENILAIAN" && (
                  <div className="mt-3 flex flex-col gap-2">
                    {justSubmitted && isCurrentSubmission && (
                      <AlertBanner variant="success">
                        Karya berhasil dikirim.
                      </AlertBanner>
                    )}
                    {isCurrentSubmission && (
                      <p className="text-[13px] text-muted">
                        Karya terkirim{" "}
                        {dateFormatter.format(
                          new Date(submittedAt.submittedAt)
                        )}
                      </p>
                    )}
                  </div>
                )}
              </div>
            </li>
          );
        })}
      </ol>
    </Card>
  );
}
