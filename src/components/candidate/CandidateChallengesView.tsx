"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ApiClientError, authApi } from "@/lib/api-client";
import { candidateChallengeApi } from "@/lib/candidate-api";
import type { User } from "@/types/auth";
import type { CandidateListItem } from "@/types/candidate";
import { AlertBanner } from "@/components/ui/AlertBanner";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { GrassDirtStrip } from "@/components/ui/GrassDirtStrip";
import { Skeleton } from "@/components/ui/Skeleton";
import { AuthGuardCard } from "@/components/layout/AuthGuardCard";
import { Navbar } from "@/components/layout/Navbar";
import { ChallengeCard } from "@/components/candidate/ChallengeCard";
import { ChallengeDetailPanel } from "@/components/candidate/ChallengeDetailPanel";

interface CandidateChallengesViewProps {
  initialChallengeId?: string;
  singleMode?: boolean;
}

export function CandidateChallengesView({
  initialChallengeId,
  singleMode = false,
}: CandidateChallengesViewProps) {
  const [user, setUser] = useState<User | null>(null);
  const [isAuthChecking, setIsAuthChecking] = useState(true);
  const [challenges, setChallenges] = useState<CandidateListItem[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(
    initialChallengeId ?? null
  );
  const [isLoadingList, setIsLoadingList] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    async function init() {
      setIsAuthChecking(true);
      setLoadError(null);
      try {
        const currentUser = await authApi.me();
        if (!active) return;
        setUser(currentUser);

        if (currentUser.role !== "CANDIDATE") {
          setIsLoadingList(false);
          return;
        }

        if (singleMode && initialChallengeId) {
          setSelectedId(initialChallengeId);
          setIsLoadingList(false);
          return;
        }

        const list = await candidateChallengeApi.list();
        if (!active) return;
        setChallenges(list);

        if (initialChallengeId) {
          setSelectedId(initialChallengeId);
        } else if (list.length > 0) {
          setSelectedId(list[0].id);
        }
      } catch (error) {
        if (!active) return;
        if (error instanceof ApiClientError && error.status === 401) {
          setUser(null);
        } else if (error instanceof ApiClientError) {
          setLoadError(error.message);
        } else {
          setLoadError("Gagal memuat daftar tantangan. Silakan muat ulang.");
        }
      } finally {
        if (active) {
          setIsAuthChecking(false);
          setIsLoadingList(false);
        }
      }
    }

    init();
    return () => {
      active = false;
    };
  }, [initialChallengeId, singleMode]);

  const refreshList = useCallback(() => {
    if (singleMode) return;
    candidateChallengeApi
      .list()
      .then(setChallenges)
      .catch(() => setLoadError("Gagal memperbarui daftar tantangan."));
  }, [singleMode]);

  if (isAuthChecking) {
    return (
      <div className="flex min-h-screen flex-col bg-sky">
        <div className="mx-auto flex w-full max-w-[1360px] flex-1 items-center justify-center px-4">
          <Card className="w-full max-w-md text-center">
            <p className="text-sm font-semibold text-muted">
              Memeriksa sesi pengguna...
            </p>
          </Card>
        </div>
        <GrassDirtStrip />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="flex min-h-screen flex-col bg-sky">
        <AuthGuardCard />
        <GrassDirtStrip />
      </div>
    );
  }

  if (user.role !== "CANDIDATE") {
    return (
      <div className="flex min-h-screen flex-col bg-sky">
        <Navbar user={user} />
        <main className="relative z-10 mx-auto flex w-full max-w-[1360px] flex-1 items-center justify-center px-4 py-10 pb-36">
          <Card className="max-w-lg">
            <h1 className="font-display text-2xl font-bold text-ink">
              Halaman Khusus Kandidat
            </h1>
            <p className="mt-2 text-sm text-muted">
              Kamu sedang masuk sebagai Recruiter. Gunakan menu Recruiter untuk
              membuat tantangan atau menilai karya kandidat.
            </p>
            <div className="mt-6">
              <Link href="/recruiter/challenges/create">
                <Button variant="primary">Ke Halaman Recruiter</Button>
              </Link>
            </div>
          </Card>
        </main>
        <GrassDirtStrip />
      </div>
    );
  }

  return (
    <div className="relative flex min-h-screen flex-col bg-sky">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute right-24 top-10 hidden h-12 w-48 rounded-full bg-card/80 lg:block"
      />

      <Navbar user={user} />

      <main className="relative z-10 mx-auto w-full max-w-[1360px] flex-1 px-4 py-7 pb-36 sm:px-10 sm:pb-36">
        <div className="rounded-[32px] border border-border bg-surface p-6 sm:p-10">
          {singleMode && (
            <Link
              href="/candidate/challenges"
              className="mb-2 inline-flex text-xs font-semibold text-grass-dark hover:underline"
            >
              ← Kembali ke semua tantangan
            </Link>
          )}
          <h1 className="font-display text-3xl font-bold text-ink sm:text-4xl">
            Tantangan
          </h1>
          <p className="mt-1 text-sm text-muted">
            Pilih tantangan, lamar, lalu kirim karyamu.
          </p>

          {loadError && (
            <div className="mt-6">
              <AlertBanner variant="error">{loadError}</AlertBanner>
            </div>
          )}

          {isLoadingList ? (
            <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-[338px_minmax(0,1fr)]">
              <div className="space-y-3">
                <Skeleton className="h-28" />
                <Skeleton className="h-28" />
              </div>
              <Skeleton className="h-96" />
            </div>
          ) : singleMode && selectedId ? (
            <div className="mt-6 max-w-3xl">
              <ChallengeDetailPanel key={selectedId} challengeId={selectedId} />
            </div>
          ) : challenges.length === 0 ? (
            !loadError && (
              <Card className="mt-6">
                <p className="text-sm text-muted">
                  Belum ada tantangan yang tersedia saat ini.
                </p>
              </Card>
            )
          ) : (
            <div className="mt-6 grid grid-cols-1 items-start gap-6 lg:grid-cols-[338px_minmax(0,1fr)]">
              <section
                aria-label="Daftar tantangan"
                className="flex flex-col gap-3"
              >
                {challenges.map((challenge) => (
                  <ChallengeCard
                    key={challenge.id}
                    challenge={challenge}
                    isSelected={challenge.id === selectedId}
                    onSelect={setSelectedId}
                  />
                ))}
              </section>
              <section className="min-w-0">
                {selectedId && (
                  <ChallengeDetailPanel
                    key={selectedId}
                    challengeId={selectedId}
                    onChanged={refreshList}
                  />
                )}
              </section>
            </div>
          )}
        </div>
      </main>

      <GrassDirtStrip />
    </div>
  );
}
