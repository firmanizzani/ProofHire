"use client";

import React, { useState } from "react";
import { ApiClientError } from "@/lib/api-client";
import { formatScore } from "@/lib/format";
import { recruiterApi } from "@/lib/recruiter-api";
import type {
  AssessmentResult,
  Criterion,
  RecruiterSubmission,
} from "@/types/recruiter";
import { Button } from "@/components/ui/Button";
import { Chip } from "@/components/ui/Chip";
import { FeedbackCard } from "@/components/ui/FeedbackCard";
import { ScoreSelector } from "@/components/recruiter/ScoreSelector";
import { ScoreSummary } from "@/components/recruiter/ScoreSummary";

interface AssessmentPanelProps {
  submission: RecruiterSubmission;
  criteria: Criterion[];
  hasNextPending: boolean;
  onAssessed: (submissionId: string, assessment: AssessmentResult) => void;
  onSelectNext: () => void;
}

function isSafeUrl(url: string): boolean {
  return /^https?:\/\//i.test(url);
}

export function AssessmentPanel({
  submission,
  criteria,
  hasNextPending,
  onAssessed,
  onSelectNext,
}: AssessmentPanelProps) {
  const [scores, setScores] = useState<Record<string, number>>({});
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState<{
    message: string;
    status: number;
  } | null>(null);
  const [justSaved, setJustSaved] = useState(false);

  const assessment = submission.assessment;
  const isAssessed = submission.assessmentStatus === "ASSESSED" && assessment;
  const allScored = criteria.every((c) => scores[c.id] !== undefined);

  function scoreFor(criterionId: string): number | null {
    if (assessment) {
      return (
        assessment.scores.find((s) => s.criterionId === criterionId)?.score ??
        null
      );
    }
    return scores[criterionId] ?? null;
  }

  function pointsFor(criterionId: string): number | null {
    return (
      assessment?.scores.find((s) => s.criterionId === criterionId)
        ?.weightedScore ?? null
    );
  }

  async function handleSave() {
    if (isSaving || !allScored || isAssessed) return;
    setIsSaving(true);
    setSaveError(null);
    try {
      const result = await recruiterApi.assess(
        submission.id,
        {
          scores: criteria.map((c) => ({
            criterionId: c.id,
            score: scores[c.id],
          })),
        },
        criteria
      );
      setJustSaved(true);
      onAssessed(submission.id, result);
    } catch (error) {
      if (error instanceof ApiClientError) {
        setSaveError({
          message: `${error.message} (${error.status})`,
          status: error.status,
        });
      } else {
        setSaveError({
          message:
            "Terjadi kesalahan jaringan. Nilai yang kamu isi tidak hilang, coba lagi.",
          status: 0,
        });
      }
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <div className="flex flex-col gap-6">
      {justSaved && assessment && (
        <FeedbackCard
          variant="success"
          title="Penilaian tersimpan!"
          actions={
            hasNextPending ? (
              <Button variant="secondary" onClick={onSelectNext}>
                Nilai kiriman berikutnya
              </Button>
            ) : undefined
          }
        >
          <p>
            Skor akhir {submission.candidate.name}:{" "}
            {formatScore(assessment.finalScore)} / 100. Status kiriman berubah
            menjadi Dinilai.
          </p>
        </FeedbackCard>
      )}

      {saveError && (
        <FeedbackCard
          variant="error"
          title="Penilaian gagal disimpan"
          actions={
            <Button onClick={handleSave} isLoading={isSaving} loadingText="Mencoba lagi...">
              Coba Lagi
            </Button>
          }
        >
          <p className="rounded-2xl border border-danger-border bg-danger-soft px-4 py-3 font-medium text-danger">
            {saveError.message}. Nilai yang kamu isi tidak hilang, coba lagi
            atau pilih kiriman lain.
          </p>
        </FeedbackCard>
      )}

      <div className="rounded-[28px] border-[1.5px] border-border bg-surface p-6 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-display text-3xl font-bold text-ink">
            {submission.candidate.name}
          </h2>
          {isAssessed ? (
            <Chip variant="grass">Sudah dinilai</Chip>
          ) : (
            <Chip variant="amber">Menunggu penilaian</Chip>
          )}
        </div>

        <div className="mt-5 rounded-[22px] border-[1.5px] border-border bg-card p-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="min-w-0">
              <p className="text-xs font-semibold text-muted">Tautan repository</p>
              <p className="mt-1 break-all text-sm font-semibold text-grass-dark">
                {submission.repositoryUrl}
              </p>
            </div>
            {isSafeUrl(submission.repositoryUrl) && (
              <a
                href={submission.repositoryUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex shrink-0 items-center justify-center rounded-full border-[1.5px] border-grass bg-card px-5 py-2.5 text-sm font-semibold text-grass-dark transition-colors hover:bg-cream/50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-grass-dark"
              >
                Buka repository
              </a>
            )}
          </div>

          <div className="mt-4 rounded-2xl bg-cream p-4">
            <p className="text-xs font-semibold text-muted">Ringkasan karya</p>
            <p className="mt-1.5 whitespace-pre-wrap break-words text-sm leading-relaxed text-ink">
              {submission.summary}
            </p>
          </div>
        </div>

        <h3 className="mt-7 text-lg font-bold text-ink">Penilaian per kriteria</h3>

        <div className="mt-4 flex flex-col gap-4">
          {criteria.map((criterion) => {
            const points = pointsFor(criterion.id);
            return (
              <div
                key={criterion.id}
                className="rounded-[22px] border-[1.5px] border-border bg-card p-5"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-3">
                    <span className="text-base font-bold text-ink">
                      {criterion.name}
                    </span>
                    <Chip variant="cream">Bobot {criterion.weight}%</Chip>
                  </div>
                  {points !== null && (
                    <span className="text-sm font-bold text-grass-dark">
                      {formatScore(points)} poin
                    </span>
                  )}
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                  <ScoreSelector
                    name={criterion.name}
                    value={scoreFor(criterion.id)}
                    disabled={Boolean(isAssessed) || isSaving}
                    onChange={(score) =>
                      setScores((prev) => ({ ...prev, [criterion.id]: score }))
                    }
                  />
                  <span className="text-xs text-muted">
                    1 = Kurang · 5 = Sangat baik
                  </span>
                </div>
              </div>
            );
          })}
        </div>

        <div className="mt-6">
          <ScoreSummary assessment={assessment} />
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
          <p className="text-xs text-muted">
            {isAssessed
              ? "Kiriman ini sudah dinilai dan tidak dapat dinilai ulang."
              : "Penilaian hanya untuk tantangan milikmu."}
          </p>
          {!isAssessed && (
            <div className="flex flex-col items-end gap-1.5">
              <Button
                onClick={handleSave}
                isLoading={isSaving}
                loadingText="Menyimpan penilaian..."
                disabled={!allScored}
              >
                Simpan Penilaian →
              </Button>
              {!allScored && (
                <p className="text-xs text-muted">
                  Beri nilai pada semua kriteria untuk menyimpan.
                </p>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
