"use client";

import React from "react";
import type { AiSummaryData } from "@/types/recruiter-m2";

interface AiSummaryPanelProps {
  aiSummary: AiSummaryData;
  isLoading: boolean;
  onGenerate: (regenerate?: boolean) => void;
}

export function AiSummaryPanel({
  aiSummary,
  isLoading,
  onGenerate,
}: AiSummaryPanelProps) {
  const canShowRegenerate =
    aiSummary.status !== "NOT_GENERATED" && aiSummary.canRetry !== false;

  return (
    <div className="rounded-[20px] border border-border bg-card p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-bold text-ink">AI summary</h3>
        </div>

        <div className="flex items-center gap-2">
          {canShowRegenerate && (
            <button
              type="button"
              disabled={isLoading}
              onClick={() => onGenerate(true)}
              className="rounded-full border-[1.5px] border-grass bg-card px-4 py-1.5 text-xs font-semibold text-grass-dark transition-colors hover:bg-cream/50 disabled:opacity-60 cursor-pointer"
            >
              {isLoading ? "Membuat..." : "Buat ulang"}
            </button>
          )}
        </div>
      </div>

      {isLoading ? (
        <div className="mt-4 space-y-2.5">
          <div className="h-4 w-1/3 animate-pulse rounded-full bg-cream" />
          <div className="h-3.5 w-full animate-pulse rounded-full bg-cream/80" />
          <div className="h-3.5 w-5/6 animate-pulse rounded-full bg-cream/80" />
        </div>
      ) : aiSummary.status === "NOT_GENERATED" ? (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-muted">Ringkasan AI belum dibuat.</p>
          <button
            type="button"
            onClick={() => onGenerate(false)}
            className="rounded-full border-[1.5px] border-grass bg-card px-4 py-2 text-xs font-semibold text-grass-dark transition-colors hover:bg-cream/50 cursor-pointer"
          >
            Buat ringkasan AI
          </button>
        </div>
      ) : aiSummary.status === "UNAVAILABLE" ? (
        <div className="mt-4 space-y-3">
          <div className="rounded-xl border border-danger-border bg-danger-soft px-3.5 py-2.5 text-xs font-medium text-danger">
            Ringkasan AI tidak tersedia
            {aiSummary.reason ? ` (${aiSummary.reason})` : ""}. Menampilkan ringkasan asli kandidat.
          </div>
          {aiSummary.originalSummary && (
            <div className="rounded-xl border border-border bg-card p-3.5 text-sm text-ink">
              <p className="mb-1 text-xs font-semibold text-muted">
                Ringkasan asli kandidat:
              </p>
              <p className="leading-relaxed">{aiSummary.originalSummary}</p>
            </div>
          )}
        </div>
      ) : (
        <div className="mt-4 space-y-3 text-sm">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-muted">
              Stack teknologi
            </p>
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              {aiSummary.techStack.map((tech) => (
                <span
                  key={tech}
                  className="rounded-full border border-border bg-cream px-2.5 py-0.5 text-xs font-semibold text-ink"
                >
                  {tech}
                </span>
              ))}
            </div>
          </div>

          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-muted">
              Klaim fitur
            </p>
            <ul className="mt-1 list-disc space-y-1 pl-5 text-ink">
              {aiSummary.claimedFeatures.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </div>

          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-muted">
              Hal yang perlu diverifikasi
            </p>
            <ul className="mt-1 list-disc space-y-1 pl-5 text-ink">
              {aiSummary.verificationItems.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </div>
  );
}
