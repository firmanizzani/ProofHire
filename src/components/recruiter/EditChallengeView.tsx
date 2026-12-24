"use client";

import React, { useEffect, useState } from "react";
import { challengeApi, type ServerChallenge } from "@/lib/challenge-api";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Skeleton } from "@/components/ui/Skeleton";
import { ChallengeForm } from "@/components/recruiter/ChallengeForm";
import { RecruiterChallengeList } from "@/components/recruiter/RecruiterChallengeList";

export function EditChallengeView({ challengeId }: { challengeId: string }) {
  const [challenge, setChallenge] = useState<ServerChallenge | null>(null);
  const [hasError, setHasError] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [listVersion, setListVersion] = useState(0);

  useEffect(() => {
    let active = true;
    challengeApi
      .detail(challengeId)
      .then((result) => {
        if (active) setChallenge(result);
      })
      .catch(() => {
        if (active) setHasError(true);
      });
    return () => {
      active = false;
    };
  }, [challengeId, attempt]);

  return (
    <div
      data-surface="soft"
      className="grid grid-cols-1 items-start gap-6 xl:grid-cols-[minmax(0,780px)_minmax(0,1fr)]"
    >
      {hasError ? (
        <Card className="flex flex-col items-center gap-3 text-center">
          <h1 className="text-lg font-semibold text-ink">
            Gagal memuat tantangan
          </h1>
          <p className="text-sm text-muted">
            Terjadi kesalahan saat mengambil data.
          </p>
          <Button
            variant="secondary"
            onClick={() => {
              setHasError(false);
              setAttempt((value) => value + 1);
            }}
          >
            Coba lagi
          </Button>
        </Card>
      ) : challenge ? (
        <ChallengeForm
          initial={challenge}
          onSaved={() => setListVersion((value) => value + 1)}
        />
      ) : (
        <div role="status" aria-label="Memuat tantangan">
          <Skeleton className="h-96" />
        </div>
      )}
      <RecruiterChallengeList
        refreshKey={listVersion}
        currentId={challengeId}
      />
    </div>
  );
}
