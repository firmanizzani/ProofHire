"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ApiClientError, authApi, candidateApi } from "@/lib/api-client";
import type { User } from "@/types/auth";
import type {
  CandidateChallengeDetail,
  CandidateChallengeListItem,
} from "@/types/challenge";
import { AlertBanner } from "@/components/ui/AlertBanner";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Chip } from "@/components/ui/Chip";
import { GrassDirtStrip } from "@/components/ui/GrassDirtStrip";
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
  const [challenges, setChallenges] = useState<CandidateChallengeListItem[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(
    initialChallengeId ?? null
  );
  const [selectedDetail, setSelectedDetail] =
    useState<CandidateChallengeDetail | null>(null);
  const [isLoadingList, setIsLoadingList] = useState(true);
  const [isLoadingDetail, setIsLoadingDetail] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [detailError, setDetailError] = useState<string | null>(null);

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

        const list = await candidateApi.listChallenges();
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

  useEffect(() => {
    if (!user || user.role !== "CANDIDATE" || !selectedId) {
      return;
    }

    let active = true;
    async function loadDetail(id: string) {
      setIsLoadingDetail(true);
      setDetailError(null);
      try {
        const detail = await candidateApi.getChallenge(id);
        if (!active) return;
        setSelectedDetail(detail);
      } catch (error) {
        if (!active) return;
        if (error instanceof ApiClientError) {
          setDetailError(error.message);
        } else {
          setDetailError("Gagal memuat detail tantangan.");
        }
        setSelectedDetail(null);
      } finally {
        if (active) {
          setIsLoadingDetail(false);
        }
      }
    }

    loadDetail(selectedId);
    return () => {
      active = false;
    };
  }, [user, selectedId]);

  function handleChallengeUpdated(updated: CandidateChallengeDetail) {
    setSelectedDetail(updated);
    setChallenges((prev) =>
      prev.map((item) =>
        item.id === updated.id
          ? {
              ...item,
              applicationStatus: updated.applicationStatus,
            }
          : item
      )
    );
  }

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
        <main className="mx-auto flex w-full max-w-[1360px] flex-1 items-center justify-center px-4 py-10">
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

      <main className="mx-auto w-full max-w-[1360px] flex-1 px-4 py-7 sm:px-10">
        <div className="rounded-[32px] border border-border bg-surface p-6 sm:p-10">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              {singleMode && (
                <Link
                  href="/candidate/challenges"
                  className="mb-2 inline-flex text-xs font-semibold text-grass-dark hover:underline"
                >
                  ← Kembali ke semua tantangan
                </Link>
              )}
              <h1 className="font-display text-3xl font-bold text-ink sm:text-4xl">
                Pilih tantangan, buktikan karyamu
              </h1>
            </div>
          </div>

          {loadError && (
            <div className="mt-6">
              <AlertBanner variant="error">{loadError}</AlertBanner>
            </div>
          )}

          {isLoadingList ? (
            <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
              <div className="space-y-4 lg:col-span-6">
                <div className="h-44 animate-pulse rounded-[24px] bg-cream/70" />
                <div className="h-44 animate-pulse rounded-[24px] bg-cream/70" />
              </div>
              <div className="lg:col-span-6">
                <div className="h-96 animate-pulse rounded-[28px] bg-cream/70" />
              </div>
            </div>
          ) : singleMode ? (
            <div className="mt-8 max-w-2xl">
              {isLoadingDetail ? (
                <div className="h-96 animate-pulse rounded-[28px] bg-cream/70" />
              ) : detailError ? (
                <AlertBanner variant="error">{detailError}</AlertBanner>
              ) : selectedDetail ? (
                <ChallengeDetailPanel
                  challenge={selectedDetail}
                  onChallengeUpdated={handleChallengeUpdated}
                />
              ) : (
                <AlertBanner variant="error">
                  Tantangan tidak ditemukan.
                </AlertBanner>
              )}
            </div>
          ) : (
            <div className="mt-8 grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
              <section className="flex flex-col gap-4 lg:col-span-6">
                <div className="flex items-center gap-2.5">
                  <h2 className="text-base font-bold text-ink">
                    Tantangan tersedia
                  </h2>
                  <Chip variant="cream">{challenges.length}</Chip>
                </div>

                {challenges.length === 0 ? (
                  <Card>
                    <p className="text-sm text-muted">
                      Belum ada tantangan yang tersedia saat ini.
                    </p>
                  </Card>
                ) : (
                  <div className="flex flex-col gap-4">
                    {challenges.map((challenge) => (
                      <ChallengeCard
                        key={challenge.id}
                        challenge={challenge}
                        isSelected={challenge.id === selectedId}
                        onSelect={setSelectedId}
                      />
                    ))}
                  </div>
                )}
              </section>

              <section className="lg:col-span-6 lg:sticky lg:top-6">
                {isLoadingDetail ? (
                  <div className="h-96 animate-pulse rounded-[28px] bg-cream/70" />
                ) : detailError ? (
                  <AlertBanner variant="error">{detailError}</AlertBanner>
                ) : selectedDetail ? (
                  <ChallengeDetailPanel
                    challenge={selectedDetail}
                    onChallengeUpdated={handleChallengeUpdated}
                  />
                ) : (
                  <Card>
                    <p className="text-sm text-muted">
                      Pilih salah satu tantangan di sebelah kiri untuk melihat
                      instruksi dan mengirim karyamu.
                    </p>
                  </Card>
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
