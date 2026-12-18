"use client";

import React from "react";
import type { UserRole } from "@/types/auth";

interface RoleSelectorCardProps {
  value: UserRole;
  onChange: (role: UserRole) => void;
  disabled?: boolean;
}

const ROLES: Array<{
  role: UserRole;
  initial: string;
  title: string;
  description: string;
}> = [
  {
    role: "CANDIDATE",
    initial: "K",
    title: "Kandidat",
    description: "Melamar tantangan dan mengirim karya",
  },
  {
    role: "RECRUITER",
    initial: "R",
    title: "Recruiter",
    description: "Membuat tantangan dan menilai karya",
  },
];

export function RoleSelectorCard({
  value,
  onChange,
  disabled = false,
}: RoleSelectorCardProps) {
  return (
    <div className="flex flex-col gap-2">
      <span className="text-sm font-semibold text-ink">Daftar sebagai</span>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {ROLES.map((item) => {
          const selected = value === item.role;
          return (
            <button
              key={item.role}
              type="button"
              disabled={disabled}
              aria-pressed={selected}
              onClick={() => onChange(item.role)}
              className={`flex flex-col items-start gap-2 rounded-[20px] border p-4 text-left transition-all cursor-pointer disabled:cursor-not-allowed disabled:opacity-60 ${
                selected
                  ? "border-grass bg-grass/10 ring-2 ring-grass/25"
                  : "border-border bg-surface hover:bg-cream/40"
              }`}
            >
              <div className="flex items-center gap-2.5">
                <span
                  className={`flex h-7 w-7 items-center justify-center rounded-lg text-xs font-bold ${
                    selected
                      ? "bg-grass text-surface"
                      : "bg-cream text-ink border border-border"
                  }`}
                >
                  {item.initial}
                </span>
                <span className="text-sm font-bold text-ink">{item.title}</span>
              </div>
              <p className="text-xs leading-relaxed text-muted">
                {item.description}
              </p>
            </button>
          );
        })}
      </div>
      <p className="text-xs text-muted">
        Peran tidak dapat diubah setelah mendaftar.
      </p>
    </div>
  );
}
