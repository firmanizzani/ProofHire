"use client";

import React from "react";
import type { CandidateChallengeListItem } from "@/types/challenge";
import { Chip } from "@/components/ui/Chip";
import { Button } from "@/components/ui/Button";

interface ChallengeCardProps {
  challenge: CandidateChallengeListItem;
  isSelected?: boolean;
  onSelect?: (id: string) => void;
}

function getStatusBadge(
  challenge: CandidateChallengeListItem,
  isSelected: boolean
) {
  const status = challenge.applicationStatus;
  if (status === "SUBMITTED" || status === "ASSESSED") {
    return { label: "Karya terkirim", variant: "grass" as const };
  }
  if (status === "APPLIED") {
    return { label: "Sudah melamar", variant: "sky" as const };
  }
  if (isSelected) {
    return { label: "Dipilih", variant: "cream" as const };
  }
  return null;
}

export function ChallengeCard({
  challenge,
  isSelected = false,
  onSelect,
}: ChallengeCardProps) {
  const badge = getStatusBadge(challenge, isSelected);

  return (
    <article
      className={`rounded-[24px] border p-6 transition-all ${
        isSelected
          ? "border-grass bg-grass/5 ring-2 ring-grass/20"
          : "border-border bg-card hover:border-grass/60"
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <Chip variant="cream">{challenge.position}</Chip>
          <Chip variant="neutral">{challenge.recruiterName}</Chip>
        </div>
        {badge && <Chip variant={badge.variant}>{badge.label}</Chip>}
      </div>

      <h3 className="mt-3.5 text-lg font-bold leading-snug text-ink">
        {challenge.title}
      </h3>

      <div className="mt-5 flex flex-wrap items-center justify-end gap-2">
        {onSelect && (
          <Button
            variant={isSelected ? "primary" : "secondary"}
            onClick={() => onSelect(challenge.id)}
            className="px-5 py-2 text-sm"
          >
            {isSelected ? "Sedang dipilih" : "Pilih tantangan"}
          </Button>
        )}
      </div>
    </article>
  );
}
