"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { m2RecruiterApi } from "@/lib/m2-api";
import type { RecruiterChallengeItem, StageSubmissionItem } from "@/types/recruiter-m2";
import { RecruiterNavbar } from "@/components/layout/RecruiterNavbar";
import { FixedGrassDirtStrip } from "@/components/ui/FixedGrassDirtStrip";
import { AiSummaryPanel } from "@/components/recruiter/AiSummaryPanel";

export default function RecruiterAssessmentsPage() {
  const [challenges, setChallenges] = useState<RecruiterChallengeItem[]>([]);
  const [selectedStageId, setSelectedStageId] = useState<string>("");
  const [selectedSubmissionId, setSelectedSubmissionId] = useState<string>("");

  const [isLoadingPage, setIsLoadingPage] = useState(true);
  const [pageError, setPageError] = useState<string | null>(null);

  const [scores, setScores] = useState<Record<string, number>>({});
  const [feedback, setFeedback] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [saveSuccess, setSaveSuccess] = useState<string | null>(null);

  const [isGeneratingAi, setIsGeneratingAi] = useState(false);

  function syncFormFromSubmission(
    sub: StageSubmissionItem | null | undefined,
    stage: { criteria: { id: string }[] } | null | undefined
  ) {
    setSaveError(null);
    setSaveSuccess(null);
    if (!sub || !stage) {
      setScores({});
      setFeedback("");
      return;
    }
    if (sub.assessment) {
      const existing: Record<string, number> = {};
      for (const item of sub.assessment.scores) {
        existing[item.criterionId] = item.score;
      }
      setScores(existing);
      setFeedback(sub.assessment.feedback);
    } else {
      const initial: Record<string, number> = {};
      for (const cr of stage.criteria) {
        initial[cr.id] = 3;
      }
      setScores(initial);
      setFeedback("");
    }
  }

  async function loadData() {
    setIsLoadingPage(true);
    setPageError(null);
    try {
      const list = await m2RecruiterApi.getChallengesWithStages();
      setChallenges(list);
      const firstStage = list[0]?.stages[0];
      if (firstStage) {
        setSelectedStageId(firstStage.id);
        const firstSub = firstStage.submissions[0];
        if (firstSub) {
          setSelectedSubmissionId(firstSub.submissionId);
          syncFormFromSubmission(firstSub, firstStage);
        }
      }
    } catch (err) {
      setPageError(
        err instanceof Error ? err.message : "Gagal memuat daftar karya."
      );
    } finally {
      setIsLoadingPage(false);
    }
  }

  useEffect(() => {
    let active = true;
    m2RecruiterApi
      .getChallengesWithStages()
      .then((list) => {
        if (!active) return;
        setChallenges(list);
        const firstStage = list[0]?.stages[0];
        if (firstStage) {
          setSelectedStageId(firstStage.id);
          const firstSub = firstStage.submissions[0];
          if (firstSub) {
            setSelectedSubmissionId(firstSub.submissionId);
            syncFormFromSubmission(firstSub, firstStage);
          }
        }
      })
      .catch((err) => {
        if (active) {
          setPageError(
            err instanceof Error ? err.message : "Gagal memuat daftar karya."
          );
        }
      })
      .finally(() => {
        if (active) setIsLoadingPage(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const currentChallenge = challenges[0] ?? null;
  const currentStage =
    currentChallenge?.stages.find((s) => s.id === selectedStageId) ?? null;
  const currentSubmission: StageSubmissionItem | null =
    currentStage?.submissions.find(
      (sub) => sub.submissionId === selectedSubmissionId
    ) ?? null;

  function handleSelectStage(stageId: string) {
    setSelectedStageId(stageId);
    const stage = currentChallenge?.stages.find((s) => s.id === stageId);
    const firstSub = stage?.submissions[0] ?? null;
    setSelectedSubmissionId(firstSub?.submissionId ?? "");
    syncFormFromSubmission(firstSub, stage);
  }

  function handleSelectSubmission(sub: StageSubmissionItem) {
    setSelectedSubmissionId(sub.submissionId);
    syncFormFromSubmission(sub, currentStage);
  }

  async function handleGenerateAi(simulateFail = false) {
    if (!currentSubmission) return;
    setIsGeneratingAi(true);
    try {
      const aiResult = await m2RecruiterApi.generateAiSummary(
        currentSubmission.submissionId,
        simulateFail
      );
      setChallenges((prev) =>
        prev.map((c) => ({
          ...c,
          stages: c.stages.map((st) => ({
            ...st,
            submissions: st.submissions.map((sub) =>
              sub.submissionId === currentSubmission.submissionId
                ? { ...sub, aiSummary: aiResult }
                : sub
            ),
          })),
        }))
      );
    } finally {
      setIsGeneratingAi(false);
    }
  }

  async function handleSubmitAssessment(e: React.FormEvent) {
    e.preventDefault();
    if (!currentSubmission || !currentStage) return;

    setSaveError(null);
    setSaveSuccess(null);

    if (!feedback.trim()) {
      setSaveError("Umpan balik kualitatif wajib diisi sebelum menyimpan.");
      return;
    }

    const scoreList = currentStage.criteria.map((cr) => ({
      criterionId: cr.id,
      score: scores[cr.id] ?? 3,
    }));

    setIsSaving(true);
    try {
      const result = await m2RecruiterApi.submitAssessment(
        currentSubmission.submissionId,
        {
          scores: scoreList,
          feedback: feedback.trim(),
        }
      );

      setChallenges((prev) =>
        prev.map((c) => ({
          ...c,
          stages: c.stages.map((st) => ({
            ...st,
            submissions: st.submissions.map((sub) =>
              sub.submissionId === currentSubmission.submissionId
                ? {
                    ...sub,
                    stageStatus: "DINILAI",
                    assessment: {
                      finalScore: result.finalScore,
                      decision: result.decision,
                      feedback: feedback.trim(),
                      scores: scoreList,
                    },
                  }
                : sub
            ),
          })),
        }))
      );

      setSaveSuccess(
        `Penilaian tersimpan. Skor akhir dari backend: ${result.finalScore.toFixed(1)} (${result.decision}).`
      );
    } catch (err) {
      setSaveError(
        err instanceof Error ? err.message : "Gagal menyimpan penilaian."
      );
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <div className="flex min-h-screen flex-col bg-sky">
      <RecruiterNavbar />

      <main className="relative z-10 mx-auto w-full max-w-[1360px] flex-1 px-4 py-7 sm:px-10">
        <div className="rounded-[32px] border border-border bg-surface p-6 sm:p-10">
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
                onClick={loadData}
                className="mt-3 rounded-[6px] border-2 border-ink bg-card px-4 py-1.5 text-xs font-semibold text-danger shadow-[3px_3px_0px_#2b2a27] transition-all active:translate-x-[2px] active:translate-y-[2px] active:shadow-none cursor-pointer"
              >
                Coba lagi
              </button>
            </div>
          ) : (
            <div className="mt-8 grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
              {/* Kolom Kiri: Pilih Tahap & Daftar Karya */}
              <section className="space-y-4 lg:col-span-4">
                <div className="rounded-[24px] border border-border bg-card p-5">
                  <p className="text-xs font-bold uppercase tracking-wide text-muted">
                    Tantangan
                  </p>
                  <p className="mt-1 text-base font-bold text-ink">
                    {currentChallenge?.title}
                  </p>

                  <label
                    htmlFor="stage-select"
                    className="mt-4 block text-xs font-bold uppercase tracking-wide text-muted"
                  >
                    Pilih tahap
                  </label>
                  <select
                    id="stage-select"
                    value={selectedStageId}
                    onChange={(e) => handleSelectStage(e.target.value)}
                    className="mt-1.5 h-11 w-full rounded-xl border border-sky bg-sky/40 px-3 text-sm font-semibold text-ink focus:border-grass focus:outline-none"
                  >
                    {currentChallenge?.stages.map((st) => (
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

                  {currentStage?.submissions.map((sub) => {
                    const active = sub.submissionId === selectedSubmissionId;
                    const isAssessed = sub.stageStatus === "DINILAI";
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
                            {sub.candidateName}
                          </span>
                          <span
                            className={`rounded-[6px] border-2 border-ink px-2.5 py-0.5 text-xs font-semibold shadow-[2px_2px_0px_#2b2a27] ${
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
                  })}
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
                          {currentSubmission.candidateEmail}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <Link
                          href={`/recruiter/applications/${currentSubmission.applicationId}`}
                          className="rounded-[6px] border-2 border-ink bg-card px-4 py-1.5 text-xs font-semibold text-grass-dark shadow-[3px_3px_0px_#2b2a27] transition-all hover:bg-cream/60 active:translate-x-[2px] active:translate-y-[2px] active:shadow-none"
                        >
                          Lihat hasil & audit log
                        </Link>
                      </div>
                    </div>

                    {/* Info Repo & Ringkasan */}
                    <div className="rounded-[20px] border border-border bg-card p-5 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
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
                      isLoading={isGeneratingAi}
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
                                  Min. nilai {cr.minScore}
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
                                    disabled={isSaving}
                                    onClick={() =>
                                      setScores((prev) => ({
                                        ...prev,
                                        [cr.id]: num,
                                      }))
                                    }
                                    className={`h-10 w-12 rounded-[6px] border-2 border-ink text-sm font-bold shadow-[2px_2px_0px_#2b2a27] transition-all active:translate-x-[1px] active:translate-y-[1px] active:shadow-none cursor-pointer ${
                                      active
                                        ? "bg-grass text-surface"
                                        : "bg-card text-ink hover:bg-cream/60"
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

                      <div className="flex flex-col gap-1.5">
                        <label
                          htmlFor="qualitative-feedback"
                          className="text-sm font-semibold text-ink"
                        >
                          Umpan balik kualitatif (wajib diisi)
                        </label>
                        <textarea
                          id="qualitative-feedback"
                          rows={3}
                          value={feedback}
                          onChange={(e) => setFeedback(e.target.value)}
                          disabled={isSaving}
                          placeholder="Tuliskan catatan kelebihan, kekurangan, atau alasan keputusan untuk kandidat..."
                          className="w-full rounded-2xl border border-border bg-surface px-4 py-3 text-sm text-ink placeholder:text-muted/70 focus:border-grass focus:bg-card focus:outline-none"
                        />
                      </div>

                      {/* Skor Akhir dari Respons Backend */}
                      <div className="flex flex-wrap items-center justify-between gap-4 rounded-[22px] border border-border bg-card p-5">
                        <div>
                          <p className="text-xs font-bold uppercase tracking-wider text-muted">
                            SKOR AKHIR
                          </p>
                          {currentSubmission.assessment ? (
                            <p className="mt-1 font-display text-4xl font-bold text-ink">
                              {currentSubmission.assessment.finalScore.toFixed(1)}{" "}
                              <span className="font-sans text-base font-semibold text-muted">
                                / 100 · {currentSubmission.assessment.decision}
                              </span>
                            </p>
                          ) : (
                            <p className="mt-1 font-display text-3xl font-bold text-muted">
                              - <span className="font-sans text-base font-semibold">/ 100</span>
                            </p>
                          )}
                        </div>

                        <button
                          type="submit"
                          disabled={isSaving}
                          className="rounded-[6px] border-2 border-ink bg-grass px-6 py-3 text-sm font-semibold text-surface shadow-[4px_4px_0px_#2b2a27] transition-all hover:bg-grass-dark active:translate-x-[2px] active:translate-y-[2px] active:shadow-none disabled:opacity-60 cursor-pointer"
                        >
                          {isSaving ? "Menyimpan..." : "Simpan penilaian"}
                        </button>
                      </div>
                    </form>
                  </div>
                )}
              </section>
            </div>
          )}
        </div>
      </main>

      <FixedGrassDirtStrip />
    </div>
  );
}
