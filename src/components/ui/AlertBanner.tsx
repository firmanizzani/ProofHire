import React from "react";

type AlertVariant = "error" | "info" | "success";

interface AlertBannerProps {
  variant?: AlertVariant;
  children: React.ReactNode;
  className?: string;
}

const variantClasses: Record<AlertVariant, string> = {
  error: "bg-danger-soft border-danger-border text-danger",
  info: "bg-sky/25 border-sky text-ink",
  success: "bg-grass/15 border-grass/40 text-grass-dark",
};

export function AlertBanner({
  variant = "error",
  children,
  className = "",
}: AlertBannerProps) {
  return (
    <div
      role={variant === "error" ? "alert" : "status"}
      className={`rounded-2xl border px-4 py-3 text-sm font-medium leading-relaxed ${variantClasses[variant]} ${className}`}
    >
      {children}
    </div>
  );
}
