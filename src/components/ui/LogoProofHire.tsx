import React from "react";

interface LogoProofHireProps {
  className?: string;
}

export function LogoProofHire({ className = "" }: LogoProofHireProps) {
  return (
    <div className={`inline-flex items-center gap-2.5 ${className}`}>
      <div
        aria-hidden="true"
        className="relative h-8 w-8 shrink-0 overflow-hidden rounded-[6px] bg-dirt"
      >
        <div className="absolute left-0 top-0 h-3 w-8 bg-grass" />
        <div className="absolute left-1 top-3 h-1 w-1.5 bg-grass" />
        <div className="absolute left-5 top-3 h-1.5 w-2 bg-grass" />
        <div className="absolute left-1.5 top-1.5 h-1.5 w-1.5 bg-grass-dark" />
        <div className="absolute left-[21px] top-1 h-1.5 w-1.5 bg-grass-dark" />
        <div className="absolute left-2 top-[21px] h-1.5 w-1.5 bg-dirt-dark" />
        <div className="absolute left-[21px] top-6 h-[5px] w-[5px] bg-dirt-dark" />
      </div>
      <span className="font-display text-2xl font-bold leading-none text-ink">
        ProofHire
      </span>
    </div>
  );
}
