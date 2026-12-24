"use client";

import React, { useCallback, useEffect, useState } from "react";
import { ApiClientError } from "@/lib/api-client";
import { candidateChallengeApi } from "@/lib/candidate-api";
import type { SubmitWorkResponseData } from "@/types/api";
import type { CandidateDetail, CandidateProgress } from "@/types/candidate";
import { AlertBanner } from "@/components/ui/AlertBanner";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { AlertIcon } from "@/components/ui/Icons";
import { Skeleton } from "@/components/ui/Skeleton";
import { ProgressTracker } from "@/components/candidate/ProgressTracker";

interface ChallengeDetailPanelProps {
  challengeId: string;
  onChanged?: () => void;
}

interface PanelData {
  detail: CandidateDetail;
  progress: CandidateProgress | null;
}

async function fetchPanelData(challengeId: string): Promise<PanelData> {
  const detail = await candidateChallengeApi.detail(challengeId);
  const progress = detail.application
    ? await candidateChallengeApi.progress(detail.application.id)
    : null;
  return { detail, progress };
}

function LoadingState() {
  return (
    <div role="status" aria-label="Memuat progress">
      <Card className="flex flex-col gap-5">
        <Skeleton className="h-5 w-40" />
        <Skeleton className="h-3 w-64" />
        {[0, 1, 2].map((item) => (
          <div key={item} className="flex items-center gap-3">
            <Skeleton className="h-7 w-7 rounded-full" />
            <div className="flex flex-col gap-1.5">
              <Skeleton className="h-2 w-16" />
              <Skeleton className="h-3 w-32" />
            </div>
          </div>
        ))}
      </Card>
    </div>
  );
}

export function ChallengeDetailPanel({
  challengeId,
  onChanged,
}: ChallengeDetailPanelProps) {
  const [data, setData] = useState<PanelData | null>(null);
  const [hasError, setHasError] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [isApplying, setIsApplying] = useState(false);
  const [applyError, setApplyError] = useState<string | null>(null);
  const [justSubmitted, setJustSubmitted] = useState(false);

  useEffect(() => {
    let active = true;
    fetchPanelData(challengeId)
      .then((result) => {
        if (active) setData(result);
      })
      .catch(() => {
        if (active) setHasError(true);
      });
    return () => {
      active = false;
    };
  }, [challengeId, attempt]);

  const reload = useCallback(() => {
    setHasError(false);
    setData(null);
    setAttempt((value) => value + 1);
  }, []);

  async function handleApply() {
    setApplyError(null);
    setIsApplying(true);
    try {
      await candidateChallengeApi.apply(challengeId);
      reload();
      onChanged?.();
    } catch (error) {
      setApplyError(
        error instanceof ApiClientError
          ? error.message
          : "Gagal melamar tantangan. Coba lagi."
      );
    } finally {
      setIsApplying(false);
    }
  }

  function handleSubmitted(submission: SubmitWorkResponseData) {
    setJustSubmitted(true);
    setData((current) => {
      if (!current?.progress || !current.detail.application) return current;
      return {
        detail: {
          ...current.detail,
          application: {
            ...current.detail.application,
            submission: {
              stageId: submission.stageId,
              submittedAt: submission.submittedAt,
            },
          },
        },
        progress: {
          ...current.progress,
          stages: current.progress.stages.map((stage) =>
            stage.id === submission.stageId
              ? { ...stage, status: "MENUNGGU_PENILAIAN" }
              : stage
          ),
        },
      };
    });
    onChanged?.();
  }

  if (hasError) {
    return (
      <Card className="flex flex-col items-center gap-3 text-center">
        <AlertIcon size={20} className="text-danger" />
        <h2 className="text-lg font-semibold text-ink">Gagal memuat progress</h2>
        <p className="text-sm text-muted">
          Terjadi kesalahan saat mengambil data.
        </p>
        <Button variant="secondary" onClick={reload}>
          Coba lagi
        </Button>
      </Card>
    );
  }

  if (!data) return <LoadingState />;

  const { detail, progress } = data;
  const currentStage =
    detail.stages.find((stage) => stage.id === progress?.activeStageId) ??
    (progress?.overallStatus === "DITERIMA"
      ? detail.stages.at(-1)
      : detail.stages[0]);

  return (
    <div className="flex flex-col gap-5">
      <div>
        <h2 className="break-words font-display text-2xl font-bold text-ink">
          {detail.title}
        </h2>
        <p className="text-xs text-muted">Posisi yang dituju</p>
        <p className="text-sm font-semibold text-ink">{detail.position}</p>
      </div>

      {progress ? (
        <ProgressTracker
          progress={progress}
          submittedAt={detail.application?.submission}
          justSubmitted={justSubmitted}
          onSubmitted={handleSubmitted}
        />
      ) : (
        <Card className="flex flex-col gap-4">
          <div>
            <h3 className="font-display text-2xl font-bold text-ink">
              Tahap seleksi
            </h3>
            <p className="text-[13px] text-muted">
              {detail.stages.length} tahap
            </p>
          </div>
          <ol className="flex flex-col gap-3">
            {detail.stages.map((stage) => (
              <li key={stage.id} className="flex items-center gap-3">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-border bg-surface text-xs font-bold text-grass-dark">
                  {stage.stageNumber}
                </span>
                <span className="min-w-0 break-words text-sm font-semibold text-ink">
                  {stage.name}
                </span>
              </li>
            ))}
          </ol>
          {applyError && <AlertBanner>{applyError}</AlertBanner>}
          <div className="flex justify-end">
            <Button
              isLoading={isApplying}
              loadingText="Memproses lamaran…"
              onClick={handleApply}
            >
              Lamar tantangan
            </Button>
          </div>
        </Card>
      )}

      <Card className="flex flex-col gap-4">
        <div>
          <h3 className="text-sm font-semibold text-ink">Deskripsi</h3>
          <p className="mt-1 whitespace-pre-line break-words text-sm leading-relaxed text-muted">
            {detail.description}
          </p>
        </div>
        {currentStage && (
          <div className="rounded-2xl bg-cream p-4">
            <h3 className="text-sm font-semibold text-ink">Instruksi tugas</h3>
            <p className="mt-2 whitespace-pre-line break-words text-[13px] leading-relaxed text-ink">
              {currentStage.instructions}
            </p>
          </div>
        )}
      </Card>
    </div>
  );
}
