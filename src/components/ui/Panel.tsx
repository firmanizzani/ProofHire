import React from "react";

interface PanelProps {
  children: React.ReactNode;
  invalid?: boolean;
  className?: string;
}

export function Panel({ children, invalid = false, className = "" }: PanelProps) {
  return (
    <section
      className={`rounded-[28px] border-[1.5px] bg-surface p-6 sm:p-8 ${
        invalid ? "border-danger" : "border-border"
      } ${className}`}
    >
      {children}
    </section>
  );
}
