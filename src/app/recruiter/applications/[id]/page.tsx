"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { m2RecruiterApi } from "@/lib/m2-api";
import type { ApplicationSummaryDetail } from "@/types/recruiter-m2";
import { RecruiterNavbar } from "@/components/layout/RecruiterNavbar";
import { FixedGrassDirtStrip } from "@/components/ui/FixedGrassDirtStrip";
import { ReactivateDialog } from "@/components/recruiter/ReactivateDialog";

function formatDate(iso: string) {
  try {
    return new Intl.DateTimeFormat("id-ID", {
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

export default function ApplicationSummaryPage() {
  const params = useParams<{ id: string }>();
  const applicationId = params.id;

  const [detail, setDetail] = useState<ApplicationSummaryDetail | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [dialogOpen, setDialogOpen] = useState(false);
  const [isReactivating, setIsReactivating] = useState(false);
  const [reactivateError, setReactivateError] = useState<string | null>(null);
  const [reactivateSuccess, setReactivateSuccess] = useState<string | null>(null);

  async function loadSummary() {
    setIsLoading(true);
    setErrorMessage(null);
    try {
      const data = await m2RecruiterApi.getApplicationSummary(applicationId);
      setDetail(data);
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "Gagal memuat ringkasan hasil."
      );
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    let active = true;
    m2RecruiterApi
      .getApplicationSummary(applicationId)
      .then((data) => {
        if (active) setDetail(data);
      })
      .catch((err) => {
        if (active) {
          setErrorMessage(
            err instanceof Error ? err.message : "Gagal memuat ringkasan hasil."
          );
        }
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [applicationId]);

  async function handleReactivate(reason: string) {
    setIsReactivating(true);
    setReactivateError(null);
    setReactivateSuccess(null);
    try {
      const updated = await m2RecruiterApi.reactivateApplication(
        applicationId,
        reason
      );
      setDetail(updated);
      setDialogOpen(false);
      setReactivateSuccess(
        "Lamaran berhasil diaktifkan kembali ke status BERJALAN."
      );
    } catch (err) {
      setReactivateError(
        err instanceof Error ? err.message : "Gagal mengaktifkan kembali lamaran."
      );
    } finally {
      setIsReactivating(false);
    }
  }

  return (
    <div className="flex min-h-screen flex-col bg-sky">
      <RecruiterNavbar />

      <main className="relative z-10 mx-auto w-full max-w-[1360px] flex-1 px-4 py-7 sm:px-10">
        <div className="rounded-[32px] border border-border bg-surface p-6 sm:p-10">
          <Link
            href="/recruiter/assessments"
            className="inline-flex text-xs font-semibold text-grass-dark hover:underline"
          >
            ← Kembali ke penilaian karya
          </Link>

          {isLoading ? (
            <div className="mt-6 space-y-4">
              <div className="h-24 animate-pulse rounded-[24px] bg-cream/70" />
              <div className="h-72 animate-pulse rounded-[24px] bg-cream/70" />
            </div>
          ) : errorMessage || !detail ? (
            <div className="mt-6 rounded-2xl border border-danger-border bg-danger-soft p-6 text-sm text-danger">
              <p className="font-semibold">
                {errorMessage ?? "Data lamaran tidak ditemukan."}
              </p>
              <button
                type="button"
                onClick={loadSummary}
                className="mt-3 rounded-[6px] border-2 border-ink bg-card px-4 py-1.5 text-xs font-semibold text-danger shadow-[3px_3px_0px_#2b2a27] transition-all active:translate-x-[2px] active:translate-y-[2px] active:shadow-none cursor-pointer"
              >
                Coba lagi
              </button>
            </div>
          ) : (
            <>
              <div className="mt-3 flex flex-wrap items-start justify-between gap-4">
                <div>
                  <h1 className="font-display text-3xl font-bold text-ink sm:text-4xl">
                    {detail.candidateName}
                  </h1>
                  <p className="mt-1 text-sm text-muted">
                    {detail.challengeTitle} · {detail.position} · Tahap aktif:{" "}
                    <span className="font-semibold text-ink">
                      {detail.activeStageName}
                    </span>
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <span
                    className={`rounded-[6px] border-2 border-ink px-4 py-1.5 text-xs font-bold shadow-[3px_3px_0px_#2b2a27] ${
                      detail.status === "GUGUR"
                        ? "bg-danger-soft text-danger"
                        : detail.status === "DITERIMA"
                          ? "bg-grass text-surface"
                          : "bg-cream text-ink"
                    }`}
                  >
                    Hasil keseluruhan: {detail.status}
                  </span>

                  {detail.status === "GUGUR" && (
                    <button
                      type="button"
                      onClick={() => {
                        setReactivateError(null);
                        setDialogOpen(true);
                      }}
                      className="rounded-[6px] border-2 border-ink bg-grass px-5 py-2 text-xs font-semibold text-surface shadow-[3px_3px_0px_#2b2a27] transition-all hover:bg-grass-dark active:translate-x-[2px] active:translate-y-[2px] active:shadow-none cursor-pointer"
                    >
                      Aktifkan kembali lamaran
                    </button>
                  )}
                </div>
              </div>

              {reactivateSuccess && (
                <div className="mt-5 rounded-2xl border border-grass/40 bg-grass/15 px-4 py-3 text-sm font-medium text-grass-dark">
                  {reactivateSuccess}
                </div>
              )}

              <div className="mt-8 grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
                {/* Hasil Per Tahap */}
                <section className="space-y-4 lg:col-span-7">
                  <h2 className="text-base font-bold text-ink">Hasil per tahap</h2>

                  {detail.stages.map((st) => (
                    <div
                      key={st.stageId}
                      className={`rounded-[24px] border-2 p-6 ${
                        st.decision === "LOLOS"
                          ? "border-grass bg-grass/10"
                          : st.decision === "GUGUR"
                            ? "border-danger-border bg-danger-soft/75"
                            : "border-border bg-card"
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <h3 className="text-base font-bold text-ink">
                            {st.stageName}
                          </h3>
                          <p className="text-xs text-muted">
                            Ambang lulus: {st.passingThreshold}
                          </p>
                        </div>

                        <div className="flex items-center gap-2">
                          {st.finalScore !== null && (
                            <span className="font-sans text-3xl font-extrabold text-ink">
                              {st.finalScore.toFixed(1)}
                            </span>
                          )}
                          {st.decision ? (
                            <span
                              className={`rounded-[6px] border-2 border-ink px-3 py-1 text-xs font-bold shadow-[2px_2px_0px_#2b2a27] ${
                                st.decision === "LOLOS"
                                  ? "bg-grass/15 text-grass-dark"
                                  : "bg-danger-soft text-danger"
                              }`}
                            >
                              {st.decision}
                            </span>
                          ) : (
                            <span className="rounded-[6px] border-2 border-ink bg-cream px-3 py-1 text-xs font-semibold text-muted shadow-[2px_2px_0px_#2b2a27]">
                              {st.status}
                            </span>
                          )}
                        </div>
                      </div>

                      {st.criteriaScores.length > 0 && (
                        <div className="mt-4 overflow-hidden rounded-2xl border border-border">
                          <table className="w-full text-left text-xs">
                            <thead className="bg-surface text-muted">
                              <tr>
                                <th className="px-3.5 py-2.5 font-semibold">
                                  Kriteria
                                </th>
                                <th className="px-3.5 py-2.5 font-semibold">
                                  Bobot
                                </th>
                                <th className="px-3.5 py-2.5 font-semibold">
                                  Min.
                                </th>
                                <th className="px-3.5 py-2.5 font-semibold">
                                  Nilai
                                </th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-border bg-card">
                              {st.criteriaScores.map((cr) => (
                                <tr key={cr.criterionName}>
                                  <td className="px-3.5 py-2.5 font-medium text-ink">
                                    {cr.criterionName}
                                  </td>
                                  <td className="px-3.5 py-2.5 text-muted">
                                    {cr.weight}%
                                  </td>
                                  <td className="px-3.5 py-2.5 text-muted">
                                    {cr.minScore}
                                  </td>
                                  <td className="px-3.5 py-2.5 font-bold text-ink">
                                    {cr.score} / 5
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      )}

                      {st.feedback && (
                        <div className="mt-3 rounded-xl bg-surface p-3.5 text-xs text-ink">
                          <span className="font-semibold text-muted">
                            Umpan balik:{" "}
                          </span>
                          {st.feedback}
                        </div>
                      )}
                    </div>
                  ))}
                </section>

                {/* Audit Log */}
                <section className="space-y-4 lg:col-span-5">
                  <h2 className="text-base font-bold text-ink">Audit log</h2>

                  <div className="space-y-3 rounded-[24px] border border-sky bg-sky/35 p-5">
                    {detail.auditLogs.map((log) => (
                      <div
                        key={log.id}
                        className="rounded-2xl border border-border bg-card p-4 text-xs"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="font-bold text-ink">
                            {log.action}{" "}
                            <span className="font-normal text-muted">
                              · {log.actorName}
                            </span>
                          </span>
                          <span className="text-muted">
                            {formatDate(log.createdAt)}
                          </span>
                        </div>

                        <div className="mt-2 flex flex-wrap gap-1.5">
                          <span className="rounded-full bg-cream px-2.5 py-0.5 font-semibold text-ink">
                            {log.statusBefore ? `${log.statusBefore} → ` : ""}
                            {log.statusAfter}
                          </span>
                          {log.stageTo && (
                            <span className="rounded-full border border-border bg-surface px-2.5 py-0.5 text-muted">
                              {log.stageFrom && log.stageFrom !== log.stageTo
                                ? `${log.stageFrom} → ${log.stageTo}`
                                : log.stageTo}
                            </span>
                          )}
                        </div>

                        {log.reason && (
                          <p className="mt-2 text-muted">{log.reason}</p>
                        )}
                      </div>
                    ))}
                  </div>
                </section>
              </div>
            </>
          )}
        </div>
      </main>

      <FixedGrassDirtStrip />

      {detail && (
        <ReactivateDialog
          candidateName={detail.candidateName}
          isOpen={dialogOpen}
          isSaving={isReactivating}
          errorMessage={reactivateError}
          onClose={() => setDialogOpen(false)}
          onConfirm={handleReactivate}
        />
      )}
    </div>
  );
}
