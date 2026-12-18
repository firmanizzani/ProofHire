import React from "react";

type FeedbackVariant = "success" | "error";

interface FeedbackCardProps {
  variant: FeedbackVariant;
  title: string;
  children?: React.ReactNode;
  actions?: React.ReactNode;
  className?: string;
}

const containerClasses: Record<FeedbackVariant, string> = {
  success: "border-grass bg-grass/15",
  error: "border-danger bg-card",
};

export function FeedbackCard({
  variant,
  title,
  children,
  actions,
  className = "",
}: FeedbackCardProps) {
  return (
    <div
      role={variant === "error" ? "alert" : "status"}
      className={`rounded-[28px] border-[1.5px] p-6 sm:p-8 ${containerClasses[variant]} ${className}`}
    >
      <div className="flex items-center gap-3.5">
        {variant === "success" && (
          <div
            aria-hidden="true"
            className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-grass text-surface"
          >
            <svg
              width="22"
              height="22"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="3"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <polyline points="20 6 9 17 4 12" />
            </svg>
          </div>
        )}
        <h2 className="font-display text-2xl font-bold text-ink">{title}</h2>
      </div>
      {children && (
        <div className="mt-4 text-sm leading-relaxed text-muted">{children}</div>
      )}
      {actions && <div className="mt-5 flex flex-wrap gap-3">{actions}</div>}
    </div>
  );
}
