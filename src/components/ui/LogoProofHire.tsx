import React from "react";

interface LogoProofHireProps {
  className?: string;
}

export function LogoProofHire({ className = "" }: LogoProofHireProps) {
  return (
    <div className={`inline-flex items-center gap-2.5 ${className}`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/logo-proofhire.png"
        alt="ProofHire"
        width={34}
        height={34}
        style={{ imageRendering: "pixelated" }}
        className="h-[34px] w-[34px] shrink-0 object-contain"
      />
      <span className="font-display text-2xl font-bold leading-none text-ink">
        ProofHire
      </span>
    </div>
  );
}
