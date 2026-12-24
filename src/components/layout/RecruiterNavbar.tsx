"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { LogoProofHire } from "@/components/ui/LogoProofHire";

export function RecruiterNavbar() {
  const pathname = usePathname();

  const links = [
    { label: "Penilaian karya", href: "/recruiter/assessments" },
    { label: "Hasil kandidat", href: "/recruiter/applications/app-202" },
  ];

  return (
    <header className="sticky top-0 z-40 mx-auto w-full max-w-[1360px] px-4 pt-4 sm:px-10 sm:pt-6">
      <nav
        aria-label="Navigasi recruiter"
        className="flex flex-wrap items-center justify-between gap-4 rounded-[28px] border border-border bg-card px-5 py-3.5 shadow-sm sm:px-7"
      >
        <div className="flex flex-wrap items-center gap-4 sm:gap-8">
          <Link href="/recruiter/assessments">
            <LogoProofHire />
          </Link>

          <div className="flex items-center gap-2">
            {links.map((item) => {
              const active = pathname.startsWith(item.href.split("/").slice(0, 3).join("/"));
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`rounded-[6px] border-2 border-ink px-4 py-1.5 text-sm font-semibold shadow-[3px_3px_0px_#2b2a27] transition-all active:translate-x-[2px] active:translate-y-[2px] active:shadow-none ${
                    active
                      ? "bg-cream text-ink"
                      : "bg-card text-muted hover:bg-cream/60 hover:text-ink"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </div>
        </div>

        <div className="inline-flex items-center gap-2 rounded-full border border-border bg-surface px-3.5 py-1.5 text-sm font-semibold text-ink">
          <span className="flex h-7 w-7 items-center justify-center rounded-full bg-grass text-xs font-bold text-surface">
            D
          </span>
          <span>Dian · Recruiter</span>
        </div>
      </nav>
    </header>
  );
}
