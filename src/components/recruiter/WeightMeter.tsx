import React from "react";
import { Chip } from "@/components/ui/Chip";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { REQUIRED_TOTAL_WEIGHT } from "@/components/recruiter/challengeFormUtils";

interface WeightMeterProps {
  total: number;
  isDirty: boolean;
}

export function WeightMeter({ total, isDirty }: WeightMeterProps) {
  const isValid = total === REQUIRED_TOTAL_WEIGHT;
  const showInvalid = isDirty && !isValid;
  const tone = isValid ? "valid" : showInvalid ? "invalid" : "neutral";
  const chipVariant = isValid ? "grass" : showInvalid ? "danger" : "cream";

  return (
    <div className="flex flex-col gap-2.5">
      <div className="flex items-center justify-between gap-3">
        <span className="text-sm font-bold text-ink">Total bobot</span>
        <Chip variant={chipVariant}>
          {total}% dari {REQUIRED_TOTAL_WEIGHT}%
        </Chip>
      </div>
      <ProgressBar value={total} tone={tone} label="Total bobot kriteria" />
    </div>
  );
}
