import React from "react";
import { LogoProofHire } from "@/components/ui/LogoProofHire";
import { Chip } from "@/components/ui/Chip";
import { Card } from "@/components/ui/Card";
import { GrassDirtStrip } from "@/components/ui/GrassDirtStrip";

interface AuthShellProps {
  headline: string;
  subheadline?: string;
  children: React.ReactNode;
}

export function AuthShell({
  headline,
  subheadline,
  children,
}: AuthShellProps) {
  return (
    <div className="relative flex min-h-screen flex-col overflow-hidden bg-sky">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute right-20 top-14 hidden h-14 w-52 rounded-full bg-card/85 lg:block"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-16 bottom-28 hidden h-12 w-40 rounded-full bg-card/70 lg:block"
      />

      <main className="relative z-10 mx-auto flex w-full max-w-[1360px] flex-1 flex-col items-center justify-center gap-10 px-4 py-12 pb-36 sm:px-10 lg:flex-row lg:items-start lg:justify-between lg:py-20 lg:pb-36">
        <section className="flex w-full max-w-[600px] flex-col items-start gap-6 lg:pt-4">
          <LogoProofHire />

          <Chip variant="cream" className="tracking-wider uppercase">
            SELEKSI BERBASIS KARYA
          </Chip>

          <h1 className="font-display text-4xl font-bold leading-tight text-ink sm:text-5xl lg:text-[56px]">
            {headline}
          </h1>

          {subheadline && (
            <p className="max-w-lg text-base leading-relaxed text-muted">
              {subheadline}
            </p>
          )}
        </section>

        <section className="w-full max-w-[520px]">
          <Card>{children}</Card>
        </section>
      </main>

      <GrassDirtStrip />
    </div>
  );
}
