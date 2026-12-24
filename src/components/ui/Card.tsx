import React from "react";

interface CardProps {
  children: React.ReactNode;
  className?: string;
}

export function Card({ children, className = "" }: CardProps) {
  return (
    <div
      className={`rounded-[28px] border border-border bg-card p-7 sm:p-9 ${className}`}
    >
      {children}
    </div>
  );
}
