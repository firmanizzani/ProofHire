"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { m2RecruiterApi } from "@/lib/m2-api";
import type {
  ChallengeListItem,
  RecruiterChallengeItem,
  StageSubmissionItem,
} from "@/types/recruiter-m2";
import { AiSummaryPanel } from "@/components/recruiter/AiSummaryPanel";

export default function RecruiterAssessmentsPage() {
  const [challengeList, setChallengeList] = useState<ChallengeListItem[]>([]);
  const [selectedChallengeId, setSelectedChallengeId] = useState<string>("");
  const [workspace, setWorkspace] = useState<RecruiterChallengeItem | null>(null);
  const [selectedStageId, setSelectedStageId] = useState<string>("");
  const [selectedSubmissionId, setSelectedSubmissionId] = useState<string>("");

  const [isLoadingPage, setIsLoadingPage] = useState(true);
  const [isLoadingWorkspace, setIsLoadingWorkspace] = useState(false);
  const [pageError, setPageError] = useState<string | null>(null);

  const [scores, setScores] = useState<Record<string, number>>({});
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [saveSuccess, setSaveSuccess] = useState<string | null>(null);
  const [generatingSubmissionId, setGeneratingSubmissionId] = useState<string | null>(
    null
  );
  const activeSubRef = useRef<string>("");

  const syncFormFromSubmission = useCallback(
    (
      sub: StageSubmissionItem | null | undefined,
      stage: { criteria: { id: string }[] } | null | undefined
    ) => {
      setSaveError(null);
      setSaveSuccess(null);
      if (!sub || !stage) {
        setScores({});
        return;
      }
      if (sub.assessment) {
        const existing: Record<string, number> = {};
        for (const item of sub.assessment.scores) {
          existing[item.criterionId] = item.score;
        }
        setScores(existing);
      } else {
        const initial: Record<string, number> = {};
        for (const cr of stage.criteria) {
          initial[cr.id] = 3;
        }
        setScores(initial);
      }
    },
    []
  );

  const hydrateSubmissionDetail = useCallback(
    async (
      submissionId: string,
      stageId: string,
      stageCriteria: { id: string }[]
    ) => {
      try {
        const [detail, aiSummary] = await Promise.all([
          m2RecruiterApi.getSubmissionDetail(submissionId),
          m2RecruiterApi.getAiSummary(submissionId),
        ]);
        if (activeSubRef.current !== submissionId) return;
        const merged: StageSubmissionItem = { ...detail, aiSummary };
        setWorkspace((prev) => {
          if (!prev) return prev;
          return {
            ...prev,
            stages: prev.stages.map((st) =>
              st.id === stageId
                ? {
                    ...st,
                    submissions: st.submissions.map((item) =>
                      item.submissionId === submissionId ? merged : item
                    ),
                  }
                : st
            ),
          };
        });
        syncFormFromSubmission(merged, { criteria: stageCriteria });
      } catch {
        // Keep list-level submission data if detail/ai-summary hydration fails silently
      }
    },
    [syncFormFromSubmission]
  );

  const loadChallengeWorkspace = useCallback(
    async (challengeId: string) => {
      setIsLoadingWorkspace(true);
      setPageError(null);
      try {
        const ws = await m2RecruiterApi.getChallengeWorkspace(challengeId);
        setWorkspace(ws);
        const firstStage =
          ws.stages.find((st) => st.submissions.length > 0) ?? ws.stages[0] ?? null;
        if (firstStage) {
          setSelectedStageId(firstStage.id);
          const firstSub = firstStage.submissions[0] ?? null;
          activeSubRef.current = firstSub?.submissionId ?? "";
          setSelectedSubmissionId(firstSub?.submissionId ?? "");
          syncFormFromSubmission(firstSub, firstStage);
          if (firstSub) {
            await hydrateSubmissionDetail(
              firstSub.submissionId,
              firstStage.id,
              firstStage.criteria
            );
          }
        } else {
          setSelectedStageId("");
          activeSubRef.current = "";
          setSelectedSubmissionId("");
          setScores({});
        }
      } catch (err) {
        setPageError(
          err instanceof Error ? err.message : "Gagal memuat daftar karya."
        );
      } finally {
        setIsLoadingWorkspace(false);
      }
    },
    [hydrateSubmissionDetail, syncFormFromSubmission]
  );

  const loadInitialData = useCallback(async () => {
    setIsLoadingPage(true);
    setPageError(null);
    try {
      const list = await m2RecruiterApi.listChallenges();
      setChallengeList(list);
      const firstId = list[0]?.id ?? "";
      setSelectedChallengeId(firstId);
      if (firstId) {
        await loadChallengeWorkspace(firstId);
      } else {
        setWorkspace(null);
      }
    } catch (err) {
      setPageError(
        err instanceof Error ? err.message : "Gagal memuat daftar tantangan."
      );
    } finally {
      setIsLoadingPage(false);
    }
  }, [loadChallengeWorkspace]);

  useEffect(() => {
    let active = true;
    m2RecruiterApi
      .listChallenges()
      .then(async (list) => {
        if (!active) return;
        setChallengeList(list);
        const firstId = list[0]?.id ?? "";
        setSelectedChallengeId(firstId);
        if (firstId) {
          await loadChallengeWorkspace(firstId);
        } else {
          setWorkspace(null);
        }
      })
      .catch((err) => {
        if (active) {
          setPageError(
            err instanceof Error ? err.message : "Gagal memuat daftar tantangan."
          );
        }
      })
      .finally(() => {
        if (active) setIsLoadingPage(false);
      });
    return () => {
      active = false;
    };
  }, [loadChallengeWorkspace]);

  const currentStage =
    workspace?.stages.find((s) => s.id === selectedStageId) ?? null;
  const currentSubmission: StageSubmissionItem | null =
    currentStage?.submissions.find(
      (sub) => sub.submissionId === selectedSubmissionId
    ) ?? null;

  async function handleSelectChallenge(challengeId: string) {
    setSelectedChallengeId(challengeId);
    if (challengeId) {
      await loadChallengeWorkspace(challengeId);
    }
  }

  async function handleSelectStage(stageId: string) {
    setSelectedStageId(stageId);
    const stage = workspace?.stages.find((s) => s.id === stageId);
    const firstSub = stage?.submissions[0] ?? null;
    activeSubRef.current = firstSub?.submissionId ?? "";
    setSelectedSubmissionId(firstSub?.submissionId ?? "");
    syncFormFromSubmission(firstSub, stage);
    if (firstSub && stage) {
      await hydrateSubmissionDetail(
        firstSub.submissionId,
        stage.id,
        stage.criteria
      );
    }
  }

  async function handleSelectSubmission(sub: StageSubmissionItem) {
    activeSubRef.current = sub.submissionId;
    setSelectedSubmissionId(sub.submissionId);
    syncFormFromSubmission(sub, currentStage);
    if (currentStage) {
      await hydrateSubmissionDetail(
        sub.submissionId,
        currentStage.id,
        currentStage.criteria
      );
    }
  }

  async function handleGenerateAi(regenerate = false) {
    if (!currentSubmission) return;
    const targetSubId = currentSubmission.submissionId;
    setGeneratingSubmissionId(targetSubId);
    try {
      const aiResult = await m2RecruiterApi.generateAiSummary(
        targetSubId,
        regenerate
      );
      setWorkspace((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          stages: prev.stages.map((st) => ({
            ...st,
            submissions: st.submissions.map((sub) =>
              sub.submissionId === targetSubId
                ? { ...sub, aiSummary: aiResult }
                : sub
            ),
          })),
        };
      });
    } catch (err) {
      setSaveError(
        err instanceof Error ? err.message : "Gagal memproses ringkasan AI."
      );
    } finally {
      setGeneratingSubmissionId((prev) => (prev === targetSubId ? null : prev));
    }
  }

  async function handleSubmitAssessment(e: React.FormEvent) {
    e.preventDefault();
    if (!currentSubmission || !currentStage) return;
    if (Boolean(currentSubmission.assessment)) return;

    setSaveError(null);
    setSaveSuccess(null);

    const scoreList = currentStage.criteria.map((cr) => ({
      criterionId: cr.id,
      score: scores[cr.id] ?? 3,
    }));

    setIsSaving(true);
    try {
      const result = await m2RecruiterApi.submitAssessment(
        currentSubmission.submissionId,
        { scores: scoreList }
      );

      setWorkspace((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          stages: prev.stages.map((st) => ({
            ...st,
            submissions: st.submissions.map((sub) =>
              sub.submissionId === currentSubmission.submissionId
                ? {
                    ...sub,
                    stageStatus: "DINILAI",
                    assessment: {
                      finalScore: result.finalScore,
                      decision: result.decision,
                      reason: result.reason,
                      scores: scoreList,
                    },
                  }
                : sub
            ),
          })),
        };
      });

      setSaveSuccess(
        `Penilaian tersimpan. Skor akhir: ${result.finalScore.toFixed(1)} (${result.decision}).`
      );
    } catch (err) {
      setSaveError(
        err instanceof Error ? err.message : "Gagal menyimpan penilaian."
      );
    } finally {
      setIsSaving(false);
    }
  }

  const isAlreadyAssessed = Boolean(currentSubmission?.assessment);

  return (
    <div data-surface="soft">
      <p className="text-xs font-bold uppercase tracking-wider text-muted">
        PENILAIAN KARYA
      </p>
      <h1 className="mt-1 font-display text-3xl font-bold text-ink sm:text-4xl">
        Nilai karya kandidat per tahap
      </h1>

      {isLoadingPage ? (
        <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="h-72 animate-pulse rounded-[24px] bg-cream/70 lg:col-span-4" />
          <div className="h-96 animate-pulse rounded-[24px] bg-cream/70 lg:col-span-8" />
        </div>
      ) : pageError ? (
        <div className="mt-6 rounded-2xl border border-danger-border bg-danger-soft p-5 text-sm text-danger">
          <p className="font-semibold">{pageError}</p>
          <button
            type="button"
            onClick={loadInitialData}
            className="mt-3 rounded-full border border-danger-border bg-card px-4 py-1.5 text-xs font-semibold text-danger hover:bg-danger-soft cursor-pointer"
          >
            Coba lagi
          </button>
        </div>
      ) : challengeList.length === 0 ? (
        <div className="mt-6 rounded-[20px] border-2 border-ink bg-card p-6 text-sm text-muted">
          Belum ada tantangan. Buat tantangan terlebih dahulu di menu Buat Tantangan.
        </div>
      ) : (
        <div className="mt-8 grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
          {/* Kolom Kiri: Pilih Tantangan + Pilih Tahap + Daftar Kiriman */}
          <section className="space-y-4 lg:col-span-4">
            <div className="rounded-[24px] border border-border bg-card p-5">
              <label
                htmlFor="challenge-select"
                className="block text-xs font-bold uppercase tracking-wide text-muted"
              >
                Tantangan
              </label>
              <select
                id="challenge-select"
                value={selectedChallengeId}
                disabled={isLoadingWorkspace}
                onChange={(e) => handleSelectChallenge(e.target.value)}
                className="mt-1.5 h-11 w-full rounded-xl border border-border bg-surface px-3 text-sm font-semibold text-ink focus:border-grass focus:outline-none"
              >
                {challengeList.map((ch) => (
                  <option key={ch.id} value={ch.id}>
                    {ch.title}
                  </option>
                ))}
              </select>

              <label
                htmlFor="stage-select"
                className="mt-4 block text-xs font-bold uppercase tracking-wide text-muted"
              >
                Pilih tahap
              </label>
              <select
                id="stage-select"
                value={selectedStageId}
                disabled={isLoadingWorkspace}
                onChange={(e) => handleSelectStage(e.target.value)}
                className="mt-1.5 h-11 w-full rounded-xl border border-sky bg-sky/40 px-3 text-sm font-semibold text-ink focus:border-grass focus:outline-none"
              >
                {workspace?.stages.map((st) => (
                  <option key={st.id} value={st.id}>
                    {st.name} (Ambang {st.passingThreshold})
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-bold text-ink">Kiriman masuk</h2>
                <span className="rounded-full border border-border bg-cream px-2.5 py-0.5 text-xs font-semibold text-ink">
                  {currentStage?.submissions.length ?? 0}
                </span>
              </div>

              {isLoadingWorkspace ? (
                <div className="h-36 animate-pulse rounded-[22px] bg-cream/70" />
              ) : (currentStage?.submissions.length ?? 0) === 0 ? (
                <div className="rounded-[22px] border border-border bg-card p-4 text-xs text-muted">
                  Belum ada kiriman karya pada tahap ini.
                </div>
              ) : (
                currentStage?.submissions.map((sub) => {
                  const active = sub.submissionId === selectedSubmissionId;
                  const isAssessed = Boolean(sub.assessment);
                  return (
                    <button
                      key={sub.submissionId}
                      type="button"
                      onClick={() => handleSelectSubmission(sub)}
                      className={`w-full rounded-[22px] border-2 p-4 text-left transition-all cursor-pointer ${
                        isAssessed
                          ? "border-grass bg-grass/10 hover:bg-grass/15"
                          : "border-[#EAB308] bg-[#FEF3C7]/75 hover:bg-[#FEF3C7]"
                      } ${active ? "ring-2 ring-ink ring-offset-1" : ""}`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-ink">
                          {sub.candidateName}{" "}
                          <span className="text-xs font-semibold text-muted">
                            · #{sub.attemptNo}
                          </span>
                        </span>
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                            isAssessed
                              ? "bg-grass text-surface"
                              : "bg-[#FEF3C7] text-[#92400E]"
                          }`}
                        >
                          {isAssessed && sub.assessment
                            ? `Dinilai · ${sub.assessment.finalScore.toFixed(1)}`
                            : "Menunggu nilai"}
                        </span>
                      </div>
                      <p className="mt-1 truncate text-xs text-muted">
                        {sub.repositoryUrl}
                      </p>
                    </button>
                  );
                })
              )}
            </div>
          </section>

          {/* Kolom Kanan: Detail Karya + AI Summary + Form Rubrik */}
          <section className="lg:col-span-8">
            {!currentSubmission || !currentStage ? (
              <div className="rounded-[28px] border border-border bg-card p-8 text-sm text-muted">
                Pilih karya kandidat di sebelah kiri untuk mulai menilai.
              </div>
            ) : (
              <div className="space-y-6 rounded-[28px] border border-[#D1D5DB] bg-[#E5E7EB]/65 p-6 sm:p-8">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h2 className="font-sans text-2xl font-bold text-ink sm:text-3xl">
                      {currentSubmission.candidateName}
                    </h2>
                    <p className="text-xs text-muted">
                      {currentSubmission.candidateEmail} · Percobaan #{currentSubmission.attemptNo}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <Link
                      href={`/recruiter/applications/${currentSubmission.applicationId}`}
                      className="rounded-full border-[1.5px] border-grass bg-card px-4 py-1.5 text-xs font-semibold text-grass-dark transition-colors hover:bg-cream/50"
                    >
                      Lihat hasil &amp; audit log
                    </Link>
                  </div>
                </div>

                {/* Info Repo & Ringkasan */}
                <div className="space-y-3 rounded-[20px] border border-border bg-card p-5">
                  <div>
                    <p className="text-xs font-semibold text-muted">
                      Tautan repository
                    </p>
                    <a
                      href={currentSubmission.repositoryUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-sm font-semibold text-grass-dark hover:underline"
                    >
                      {currentSubmission.repositoryUrl}
                    </a>
                  </div>
                  <div className="border-t border-border pt-3">
                    <p className="text-xs font-semibold text-muted">
                      Ringkasan karya
                    </p>
                    <p className="mt-1 text-sm leading-relaxed text-ink">
                      {currentSubmission.summary}
                    </p>
                  </div>
                </div>

                {/* Panel AI Summary */}
                <AiSummaryPanel
                  aiSummary={currentSubmission.aiSummary}
                  isLoading={
                    generatingSubmissionId === currentSubmission.submissionId
                  }
                  onGenerate={handleGenerateAi}
                />

                {/* Form Penilaian Rubrik */}
                <form onSubmit={handleSubmitAssessment} className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="text-base font-bold text-ink">
                      Penilaian rubrik ({currentStage.name})
                    </h3>
                    <span className="text-xs font-semibold text-muted">
                      Ambang lulus: {currentStage.passingThreshold}
                    </span>
                  </div>

                  {saveError && (
                    <div className="rounded-2xl border border-danger-border bg-danger-soft px-4 py-3 text-sm font-medium text-danger">
                      {saveError}
                    </div>
                  )}

                  {saveSuccess && (
                    <div className="rounded-2xl border border-grass/40 bg-grass/15 px-4 py-3 text-sm font-medium text-grass-dark">
                      {saveSuccess}
                    </div>
                  )}

                  {currentStage.criteria.map((cr) => {
                    const selectedScore = scores[cr.id] ?? 3;
                    return (
                      <div
                        key={cr.id}
                        className="rounded-[20px] border border-border bg-card p-4"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="font-bold text-ink">{cr.name}</span>
                          <div className="flex items-center gap-2 text-xs">
                            <span className="rounded-full bg-cream px-2.5 py-0.5 font-semibold text-ink">
                              Bobot {cr.weight}%
                            </span>
                            <span className="rounded-full border border-border bg-card px-2.5 py-0.5 font-semibold text-muted">
                              Min. nilai {cr.minimumScore}
                            </span>
                          </div>
                        </div>

                        <div className="mt-3 flex flex-wrap items-center gap-2">
                          {[1, 2, 3, 4, 5].map((num) => {
                            const active = selectedScore === num;
                            return (
                              <button
                                key={num}
                                type="button"
                                disabled={isSaving || isAlreadyAssessed}
                                onClick={() =>
                                  setScores((prev) => ({
                                    ...prev,
                                    [cr.id]: num,
                                  }))
                                }
                                className={`h-10 w-12 rounded-xl border text-sm font-bold transition-colors disabled:cursor-not-allowed disabled:opacity-70 cursor-pointer ${
                                  active
                                    ? "border-grass bg-grass text-surface"
                                    : "border-border bg-surface text-ink hover:bg-cream/60"
                                }`}
                              >
                                {num}
                              </button>
                            );
                          })}
                          <span className="ml-auto text-xs text-muted">
                            1 = Kurang · 5 = Sangat baik
                          </span>
                        </div>
                      </div>
                    );
                  })}

                  {/* Skor Akhir dari Respons Backend */}
                  <div className="flex flex-wrap items-center justify-between gap-4 rounded-[22px] border border-border bg-card p-5">
                    <div>
                      <p className="text-xs font-bold uppercase tracking-wider text-muted">
                        SKOR AKHIR
                      </p>
                      {currentSubmission.assessment ? (
                        <div>
                          <p className="mt-1 font-display text-4xl font-bold text-ink">
                            {currentSubmission.assessment.finalScore.toFixed(1)}{" "}
                            <span className="font-sans text-base font-semibold text-muted">
                              / 100 · {currentSubmission.assessment.decision}
                            </span>
                          </p>
                          {currentSubmission.assessment.reason && (
                            <p className="mt-1 text-xs text-muted">
                              {currentSubmission.assessment.reason}
                            </p>
                          )}
                        </div>
                      ) : (
                        <p className="mt-1 font-display text-3xl font-bold text-muted">
                          -{" "}
                          <span className="font-sans text-base font-semibold">
                            / 100
                          </span>
                        </p>
                      )}
                    </div>

                    <button
                      type="submit"
                      disabled={isSaving || isAlreadyAssessed}
                      className="rounded-full bg-grass px-6 py-3 text-sm font-semibold text-surface shadow-[0px_4px_0px_#4c8a3f] transition-all hover:bg-grass-dark active:translate-y-[2px] active:shadow-[0px_2px_0px_#4c8a3f] disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer"
                    >
                      {isAlreadyAssessed
                        ? "Sudah dinilai"
                        : isSaving
                          ? "Menyimpan..."
                          : "Simpan penilaian"}
                    </button>
                  </div>
                </form>
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
