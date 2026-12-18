"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ApiClientError } from "@/lib/api-client";
import { recruiterApi } from "@/lib/recruiter-api";
import type {
  AssessmentResult,
  RecruiterChallengeDetail,
  RecruiterChallengeSummary,
} from "@/types/recruiter";
import { AlertBanner } from "@/components/ui/AlertBanner";
import { Button } from "@/components/ui/Button";
import { Chip } from "@/components/ui/Chip";
import { Panel } from "@/components/ui/Panel";
import { Select } from "@/components/ui/Select";
import { Skeleton } from "@/components/ui/Skeleton";
import { AssessmentPanel } from "@/components/recruiter/AssessmentPanel";
import { SubmissionListItem } from "@/components/recruiter/SubmissionListItem";

function errorText(error: unknown, fallback: string): string {
  return error instanceof ApiClientError ? error.message : fallback;
}

function DetailSkeleton() {
  return (
    <div className="rounded-[28px] border-[1.5px] border-border bg-card p-6 sm:p-8">
      <Skeleton className="h-6 w-48" />
      <Skeleton className="mt-5 h-4 w-full" />
      <Skeleton className="mt-3 h-4 w-5/6" />
      <Skeleton className="mt-3 h-4 w-4/5" />
      <Skeleton className="mt-6 h-32 w-full" />
      <p className="mt-4 text-xs text-muted">Memuat kiriman...</p>
    </div>
  );
}

export function AssessmentsView() {
  const [challenges, setChallenges] = useState<RecruiterChallengeSummary[]>([]);
  const [challengeId, setChallengeId] = useState("");
  const [detail, setDetail] = useState<RecruiterChallengeDetail | null>(null);
  const [submissionId, setSubmissionId] = useState<string | null>(null);
  const [isLoadingList, setIsLoadingList] = useState(true);
  const [isLoadingDetail, setIsLoadingDetail] = useState(false);
  const [listError, setListError] = useState<string | null>(null);
  const [detailError, setDetailError] = useState<string | null>(null);

  const loadDetail = useCallback(async (id: string) => {
    setIsLoadingDetail(true);
    setDetailError(null);
    setDetail(null);
    setSubmissionId(null);
    try {
      const result = await recruiterApi.getChallenge(id);
      setDetail(result);
      setSubmissionId(
        (result.submissions.find((s) => s.assessmentStatus === "PENDING") ??
          result.submissions[0])?.id ?? null
      );
    } catch (error) {
      setDetailError(
        errorText(error, "Gagal memuat kiriman. Silakan coba lagi.")
      );
    } finally {
      setIsLoadingDetail(false);
    }
  }, []);

  useEffect(() => {
    let active = true;

    async function loadChallenges() {
      setIsLoadingList(true);
      setListError(null);
      try {
        const list = await recruiterApi.listChallenges();
        if (!active) return;
        setChallenges(list);
        if (list.length > 0) {
          setChallengeId(list[0].id);
        }
      } catch (error) {
        if (!active) return;
        setListError(
          errorText(error, "Gagal memuat daftar tantangan. Silakan muat ulang.")
        );
      } finally {
        if (active) setIsLoadingList(false);
      }
    }

    loadChallenges();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!challengeId) return;
    let active = true;
    Promise.resolve().then(() => {
      if (active) loadDetail(challengeId);
    });
    return () => {
      active = false;
    };
  }, [challengeId, loadDetail]);

  function handleAssessed(id: string, assessment: AssessmentResult) {
    setDetail((prev) =>
      prev
        ? {
            ...prev,
            submissions: prev.submissions.map((item) =>
              item.id === id
                ? { ...item, assessmentStatus: "ASSESSED", assessment }
                : item
            ),
          }
        : prev
    );
  }

  const submissions = detail?.submissions ?? [];
  const selected = submissions.find((s) => s.id === submissionId) ?? null;
  const nextPending = submissions.find(
    (s) => s.assessmentStatus === "PENDING" && s.id !== submissionId
  );

  return (
    <div>
      <p className="text-xs font-bold uppercase tracking-wide text-muted">
        Penilaian karya
      </p>
      <h1 className="mt-2 font-display text-3xl font-bold leading-tight text-ink sm:text-4xl">
        Nilai karya, lihat skor <span className="text-grass-dark">berbobot</span>
      </h1>
      <p className="mt-3 text-sm text-muted">
        Beri nilai 1–5 pada tiap kriteria. Skor akhir 0–100 dihitung otomatis
        oleh backend dari nilai dan bobot yang tersimpan.
      </p>

      {listError && (
        <div className="mt-6">
          <AlertBanner variant="error">{listError}</AlertBanner>
        </div>
      )}

      {isLoadingList ? (
        <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-5">
            <Skeleton className="h-12" />
            <Skeleton className="h-24" />
            <Skeleton className="h-24" />
          </div>
          <div className="lg:col-span-7">
            <DetailSkeleton />
          </div>
        </div>
      ) : challenges.length === 0 && !listError ? (
        <Panel className="mt-8 max-w-xl">
          <h2 className="text-lg font-bold text-ink">Belum ada tantangan</h2>
          <p className="mt-2 text-sm text-muted">
            Buat tantangan pertamamu agar kandidat dapat melamar dan mengirim
            karya.
          </p>
          <div className="mt-5">
            <Link href="/recruiter/challenges/create">
              <Button variant="primary">Buat Tantangan</Button>
            </Link>
          </div>
        </Panel>
      ) : (
        <div className="mt-8 grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
          <section className="flex flex-col gap-4 lg:col-span-5">
            <div className="flex items-center gap-2.5">
              <h2 className="text-lg font-bold text-ink">Kiriman masuk</h2>
              <Chip variant="cream">{submissions.length}</Chip>
            </div>

            <Select
              label="Pilih tantangan"
              hideLabel
              value={challengeId}
              onChange={(event) => setChallengeId(event.target.value)}
              options={challenges.map((item) => ({
                value: item.id,
                label: item.title,
              }))}
              disabled={isLoadingDetail}
            />

            {isLoadingDetail ? (
              <div className="flex flex-col gap-3">
                <Skeleton className="h-24" />
                <Skeleton className="h-24" />
              </div>
            ) : detailError ? (
              <div className="flex flex-col gap-3">
                <AlertBanner variant="error">{detailError}</AlertBanner>
                <div>
                  <Button
                    variant="secondary"
                    onClick={() => loadDetail(challengeId)}
                  >
                    Coba Lagi
                  </Button>
                </div>
              </div>
            ) : submissions.length === 0 ? (
              <Panel className="p-5 sm:p-5">
                <p className="text-sm text-muted">
                  Belum ada kiriman untuk tantangan ini.
                </p>
              </Panel>
            ) : (
              <div className="flex flex-col gap-3">
                {submissions.map((item) => (
                  <SubmissionListItem
                    key={item.id}
                    submission={item}
                    isSelected={item.id === submissionId}
                    onSelect={setSubmissionId}
                  />
                ))}
              </div>
            )}
          </section>

          <section className="lg:col-span-7">
            {isLoadingDetail ? (
              <DetailSkeleton />
            ) : selected && detail ? (
              <AssessmentPanel
                key={selected.id}
                submission={selected}
                criteria={detail.stage.criteria}
                hasNextPending={Boolean(nextPending)}
                onAssessed={handleAssessed}
                onSelectNext={() => {
                  if (nextPending) setSubmissionId(nextPending.id);
                }}
              />
            ) : (
              <Panel>
                <p className="text-sm text-muted">
                  Pilih salah satu kiriman di sebelah kiri untuk melihat tautan
                  repository, ringkasan, dan memberi nilai.
                </p>
              </Panel>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
