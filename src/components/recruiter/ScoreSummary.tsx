import React from "react";
import { formatScore } from "@/lib/format";
import type { AssessmentResult } from "@/types/recruiter";

interface ScoreSummaryProps {
  assessment: AssessmentResult | null;
}

export function ScoreSummary({ assessment }: ScoreSummaryProps) {
  const formulaParts = assessment
    ? assessment.scores.map((item) => `${item.weight} × ${item.score}/5`)
    : [];
  const pointParts = assessment
    ? assessment.scores.map((item) => formatScore(item.weightedScore))
    : [];

  return (
    <div className="rounded-[24px] border-[1.5px] border-grass bg-grass/15 p-6">
      <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:gap-10">
        <div className="shrink-0">
          <p className="text-xs font-bold uppercase tracking-wide text-grass-dark">
            Skor akhir
          </p>
          <p className="mt-2 flex items-baseline gap-2">
            <span className="font-display text-6xl font-bold leading-none text-grass-dark">
              {assessment ? formatScore(assessment.finalScore) : "—"}
            </span>
            <span className="text-lg font-semibold text-muted">/ 100</span>
          </p>
        </div>

        <div className="min-w-0 text-sm">
          <p className="font-bold text-ink">Rumus: Σ bobot × nilai / 5</p>
          {assessment ? (
            <p className="mt-1.5 break-words text-muted">
              {formulaParts.join(" + ")} = {pointParts.join(" + ")} ={" "}
              {formatScore(assessment.finalScore)}
            </p>
          ) : (
            <p className="mt-1.5 text-muted">
              Skor belum dihitung. Skor muncul setelah penilaian disimpan.
            </p>
          )}
          <p className="mt-1.5 text-xs text-muted">
            Dihitung di backend dan dibulatkan 1 desimal. Tampilan hanya
            menampilkan hasil API.
          </p>
        </div>
      </div>
    </div>
  );
}
