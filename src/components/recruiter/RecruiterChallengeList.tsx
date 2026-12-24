"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { recruiterApi } from "@/lib/recruiter-api";
import type { RecruiterChallengeSummary } from "@/types/recruiter";
import { AlertBanner } from "@/components/ui/AlertBanner";
import { Card } from "@/components/ui/Card";
import { Skeleton } from "@/components/ui/Skeleton";

interface RecruiterChallengeListProps {
  refreshKey?: number;
  currentId?: string;
}

export function RecruiterChallengeList({
  refreshKey = 0,
  currentId,
}: RecruiterChallengeListProps) {
  const [items, setItems] = useState<RecruiterChallengeSummary[] | null>(null);
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    let active = true;
    recruiterApi
      .listChallenges()
      .then((result) => {
        if (!active) return;
        setItems(result);
        setHasError(false);
      })
      .catch(() => {
        if (active) setHasError(true);
      });
    return () => {
      active = false;
    };
  }, [refreshKey]);

  return (
    <aside aria-label="Tantangan kamu">
      <Card className="flex flex-col gap-3">
        <h2 className="font-display text-2xl font-bold text-ink">
          Tantangan kamu
        </h2>
        {hasError ? (
          <AlertBanner>Gagal memuat daftar tantangan.</AlertBanner>
        ) : !items ? (
          <Skeleton className="h-24" />
        ) : items.length === 0 ? (
          <p className="text-sm text-muted">Belum ada tantangan.</p>
        ) : (
          <ul className="flex flex-col gap-2">
            {items.map((item) => (
              <li key={item.id}>
                <Link
                  href={`/recruiter/challenges/${item.id}/edit`}
                  aria-current={item.id === currentId ? "page" : undefined}
                  className={`block rounded-2xl border p-4 transition-colors focus-visible:outline-2 focus-visible:outline-grass-dark ${
                    item.id === currentId
                      ? "border-grass bg-grass/15"
                      : "border-border hover:border-grass/60"
                  }`}
                >
                  <span className="block break-words text-sm font-semibold text-ink">
                    {item.title}
                  </span>
                  <span className="block text-xs text-muted">
                    {item.position}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </aside>
  );
}
