"use client";

import React from "react";
import { Input } from "@/components/ui/Input";
import type { CriterionDraft } from "@/components/recruiter/challengeFormUtils";

interface CriterionRowProps {
  index: number;
  row: CriterionDraft;
  weightInvalid: boolean;
  canRemove: boolean;
  disabled?: boolean;
  error?: { name?: string; weight?: string };
  onChange: (key: string, field: "name" | "weight", value: string) => void;
  onRemove: (key: string) => void;
}

export function CriterionRow({
  index,
  row,
  weightInvalid,
  canRemove,
  disabled = false,
  error,
  onChange,
  onRemove,
}: CriterionRowProps) {
  const rowMessage = error?.name ?? error?.weight;

  return (
    <div className="flex flex-col gap-1.5">
      <div className="grid grid-cols-[minmax(0,1fr)_112px_48px] items-center gap-3 sm:grid-cols-[minmax(0,1fr)_130px_48px]">
        <Input
          label={`Nama kriteria ${index + 1}`}
          hideLabel
          value={row.name}
          onChange={(event) => onChange(row.key, "name", event.target.value)}
          placeholder="Nama kriteria"
          invalid={Boolean(error?.name)}
          disabled={disabled}
          maxLength={150}
        />
        <Input
          label={`Bobot kriteria ${index + 1}`}
          hideLabel
          suffix="%"
          inputMode="numeric"
          value={row.weight}
          onChange={(event) =>
            onChange(row.key, "weight", event.target.value.replace(/\D/g, "").slice(0, 3))
          }
          placeholder="0"
          invalid={weightInvalid || Boolean(error?.weight)}
          disabled={disabled}
        />
        <button
          type="button"
          onClick={() => onRemove(row.key)}
          disabled={!canRemove || disabled}
          aria-label={`Hapus kriteria ${index + 1}`}
          className="flex h-12 w-12 cursor-pointer items-center justify-center rounded-2xl border border-border bg-card text-muted transition-colors hover:bg-cream/60 hover:text-ink focus-visible:outline-2 focus-visible:outline-grass disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-card"
        >
          <svg
            aria-hidden="true"
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <line x1="18" y1="6" x2="6" y2="18" />
            <line x1="6" y1="6" x2="18" y2="18" />
          </svg>
        </button>
      </div>
      {rowMessage && (
        <p className="text-xs font-medium text-danger">{rowMessage}</p>
      )}
    </div>
  );
}
