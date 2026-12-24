import React from "react";
import { AlertIcon, CheckIcon } from "@/components/ui/Icons";
import { REQUIRED_TOTAL_WEIGHT } from "@/components/recruiter/challengeFormUtils";

export function WeightMeter({ total }: { total: number }) {
  const isValid = total === REQUIRED_TOTAL_WEIGHT;

  return (
    <div className="border-t border-border pt-3" aria-live="polite">
      <div className="flex items-center justify-between gap-3 text-sm font-semibold">
        <span className="text-ink">Total bobot</span>
        <span
          className={`inline-flex items-center gap-1.5 ${
            isValid ? "text-ink" : "text-danger"
          }`}
        >
          {isValid ? (
            <CheckIcon className="text-grass-dark" />
          ) : (
            <AlertIcon />
          )}
          {total}%
        </span>
      </div>
      {!isValid && (
        <p className="mt-2 text-xs font-semibold text-danger">
          Total bobot harus {REQUIRED_TOTAL_WEIGHT}%.
        </p>
      )}
    </div>
  );
}
