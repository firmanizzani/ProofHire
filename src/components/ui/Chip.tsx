import React from "react";

type ChipVariant =
  | "cream"
  | "grass"
  | "sky"
  | "danger"
  | "neutral"
  | "amber";

interface ChipProps {
  children: React.ReactNode;
  variant?: ChipVariant;
  className?: string;
}

const variantClasses: Record<ChipVariant, string> = {
  cream: "bg-cream text-ink border border-border",
  grass: "bg-grass/15 text-grass-dark border border-grass/30",
  sky: "bg-sky/40 text-ink border border-sky",
  danger: "bg-danger-soft text-danger border border-danger-border",
  neutral: "bg-surface text-muted border border-border",
  amber: "bg-amber-50 text-amber-700 border border-amber-200",
};

export function Chip({
  children,
  variant = "cream",
  className = "",
}: ChipProps) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold leading-none ${variantClasses[variant]} ${className}`}
    >
      {children}
    </span>
  );
}
