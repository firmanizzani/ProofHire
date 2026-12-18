import React from "react";

type ProgressTone = "valid" | "invalid" | "neutral";

interface ProgressBarProps {
  value: number;
  max?: number;
  tone?: ProgressTone;
  label: string;
  className?: string;
}

const toneClasses: Record<ProgressTone, string> = {
  valid: "bg-grass",
  invalid: "bg-danger",
  neutral: "bg-dirt",
};

export function ProgressBar({
  value,
  max = 100,
  tone = "neutral",
  label,
  className = "",
}: ProgressBarProps) {
  const percent = Math.min(100, Math.max(0, (value / max) * 100));

  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={max}
      aria-valuenow={Math.min(value, max)}
      className={`h-2.5 w-full overflow-hidden rounded-full bg-cream ${className}`}
    >
      <div
        className={`h-full rounded-full transition-all duration-300 ${toneClasses[tone]}`}
        style={{ width: `${percent}%` }}
      />
    </div>
  );
}
