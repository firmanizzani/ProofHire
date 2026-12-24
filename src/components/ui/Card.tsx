import React from "react";

interface CardProps {
  children: React.ReactNode;
  className?: string;
}

export function Card({ children, className = "" }: CardProps) {
  return (
    <div
      className={`rounded-[6px] border-2 border-ink bg-card p-7 shadow-[3px_3px_0px_#2b2a27] sm:p-9 ${className}`}
    >
      {children}
    </div>
  );
}
