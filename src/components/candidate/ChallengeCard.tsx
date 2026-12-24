"use client";

import React from "react";
import type { CandidateListItem } from "@/types/candidate";
import { Chip } from "@/components/ui/Chip";

interface ChallengeCardProps {
  challenge: CandidateListItem;
  isSelected: boolean;
  onSelect: (id: string) => void;
}

function getStatusBadge({ applicationStatus, application }: CandidateListItem) {
  if (application?.overallStatus === "DITERIMA") {
    return { label: "Diterima", variant: "grass" } as const;
  }
  if (application?.overallStatus === "GUGUR") {
    return { label: "Gugur", variant: "danger" } as const;
  }
  if (applicationStatus === "SUBMITTED") {
    return { label: "Karya terkirim", variant: "grass" } as const;
  }
  if (applicationStatus === "APPLIED") {
    return { label: "Sudah dilamar", variant: "cream" } as const;
  }
  return null;
}

export function ChallengeCard({
  challenge,
  isSelected,
  onSelect,
}: ChallengeCardProps) {
  const badge = getStatusBadge(challenge);

  return (
    <button
      type="button"
      aria-pressed={isSelected}
      onClick={() => onSelect(challenge.id)}
      className={`flex w-full cursor-pointer flex-col items-start gap-1.5 rounded-[24px] border p-[18px] text-left transition-colors focus-visible:outline-2 focus-visible:outline-grass-dark ${
        isSelected
          ? "border-grass bg-grass/15"
          : "border-border bg-card hover:border-grass/60"
      }`}
    >
      <span className="break-words text-sm font-semibold text-ink">
        {challenge.title}
      </span>
      <span className="text-xs text-muted">{challenge.position}</span>
      {badge && <Chip variant={badge.variant}>{badge.label}</Chip>}
    </button>
  );
}
