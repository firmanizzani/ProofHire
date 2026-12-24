"use client";

import React from "react";
import { TrashIcon } from "@/components/ui/Icons";
import { Input } from "@/components/ui/Input";
import {
  LIMITS,
  type CriterionDraft,
  type CriterionField,
} from "@/components/recruiter/challengeFormUtils";

interface CriterionRowProps {
  index: number;
  row: CriterionDraft;
  weightInvalid: boolean;
  canRemove: boolean;
  locked: boolean;
  disabled: boolean;
  error?: Partial<Record<CriterionField, string>>;
  onChange: (key: string, field: CriterionField, value: string) => void;
  onRemove: (key: string) => void;
}

const LOCKED_CLASS = "disabled:bg-cream disabled:text-muted";

export function CriterionRow({
  index,
  row,
  weightInvalid,
  canRemove,
  locked,
  disabled,
  error,
  onChange,
  onRemove,
}: CriterionRowProps) {
  const message = error?.name ?? error?.weight ?? error?.minimumScore;
  const inputDisabled = locked || disabled;
  const inputClass = locked ? LOCKED_CLASS : "";

  return (
    <div className="flex flex-col gap-1.5">
      <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)_40px] items-center gap-2 sm:grid-cols-[minmax(0,1fr)_105px_105px_40px]">
        <div className="col-span-3 min-w-0 sm:col-span-1">
          <Input
            label={`Nama kriteria ${index + 1}`}
            hideLabel
            placeholder="Nama kriteria"
            maxLength={LIMITS.criterionName}
            value={row.name}
            onChange={(event) => onChange(row.key, "name", event.target.value)}
            invalid={Boolean(error?.name)}
            disabled={inputDisabled}
            className={inputClass}
          />
        </div>
        <Input
          label={`Bobot kriteria ${index + 1} dalam persen`}
          hideLabel
          suffix="%"
          inputMode="numeric"
          placeholder="0"
          value={row.weight}
          onChange={(event) =>
            onChange(
              row.key,
              "weight",
              event.target.value.replace(/\D/g, "").slice(0, 3)
            )
          }
          invalid={weightInvalid || Boolean(error?.weight)}
          disabled={inputDisabled}
          className={inputClass}
        />
        <Input
          label={`Minimum score kriteria ${index + 1}`}
          hideLabel
          suffix="/5"
          inputMode="numeric"
          value={row.minimumScore}
          onChange={(event) =>
            onChange(
              row.key,
              "minimumScore",
              event.target.value.replace(/[^1-5]/g, "").slice(-1)
            )
          }
          invalid={Boolean(error?.minimumScore)}
          disabled={inputDisabled}
          className={inputClass}
        />
        {!locked && (
          <button
            type="button"
            onClick={() => onRemove(row.key)}
            disabled={!canRemove || disabled}
            aria-label={`Hapus kriteria ${index + 1}`}
            className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-xl text-muted hover:bg-cream/60 hover:text-ink focus-visible:outline-2 focus-visible:outline-grass disabled:cursor-not-allowed disabled:opacity-40"
          >
            <TrashIcon />
          </button>
        )}
      </div>
      {message && <p className="text-xs font-medium text-danger">{message}</p>}
    </div>
  );
}
