"use client";

import React, { useState } from "react";
import { ApiClientError, candidateApi } from "@/lib/api-client";
import type {
  ApplicationStatus,
  CandidateApplication,
  CandidateChallengeDetail,
  CandidateSubmission,
} from "@/types/challenge";
import { AlertBanner } from "@/components/ui/AlertBanner";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Chip } from "@/components/ui/Chip";
import { SubmissionSteps } from "@/components/candidate/SubmissionSteps";
import { SubmitWorkForm } from "@/components/candidate/SubmitWorkForm";
import { SubmissionSuccessCard } from "@/components/candidate/SubmissionSuccessCard";

interface ChallengeDetailPanelProps {
  challenge: CandidateChallengeDetail;
  onChallengeUpdated: (updated: CandidateChallengeDetail) => void;
  onBackToList?: () => void;
}

export function ChallengeDetailPanel({
  challenge,
  onChallengeUpdated,
  onBackToList,
}: ChallengeDetailPanelProps) {
  const [isApplying, setIsApplying] = useState(false);
  const [applyError, setApplyError] = useState<string | null>(null);
  const [applySuccessMsg, setApplySuccessMsg] = useState<string | null>(null);

  const status: ApplicationStatus = challenge.applicationStatus;

  async function handleApply() {
    setApplyError(null);
    setApplySuccessMsg(null);
    setIsApplying(true);

    try {
      const application: CandidateApplication = await candidateApi.apply(
        challenge.id
      );
      setApplySuccessMsg(
        "Lamaran berhasil dikirim! Sekarang kamu bisa mengirim karyamu."
      );
      onChallengeUpdated({
        ...challenge,
        applicationStatus: "APPLIED",
        application,
      });
    } catch (error) {
      if (error instanceof ApiClientError) {
        setApplyError(error.message);
      } else {
        setApplyError("Gagal melamar tantangan. Silakan coba lagi.");
      }
    } finally {
      setIsApplying(false);
    }
  }

  function handleSubmissionSuccess(submission: CandidateSubmission) {
    if (!challenge.application) return;
    onChallengeUpdated({
      ...challenge,
      applicationStatus: "SUBMITTED",
      application: {
        ...challenge.application,
        status: "SUBMITTED",
        submission,
      },
    });
  }

  return (
    <Card className="flex flex-col gap-5">
      {challenge.application?.submission ? (
        <SubmissionSuccessCard
          challengeTitle={challenge.title}
          submission={challenge.application.submission}
          onBackToList={onBackToList}
        />
      ) : (
        <>
          <div className="flex flex-col gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <Chip variant="cream">{challenge.position}</Chip>
              <Chip variant="neutral">{challenge.recruiterName}</Chip>
              <Chip variant="sky">Tahap {challenge.stageNumber}</Chip>
            </div>
            <h2 className="mt-1 font-sans text-2xl font-bold text-ink sm:text-3xl">
              {challenge.title}
            </h2>
          </div>

          <SubmissionSteps status={status} />

          {status === "NOT_APPLIED" ? (
            <AlertBanner variant="info">
              Lamar tantangan ini dulu sebelum bisa mengirim karya. Satu lamaran
              berlaku per tantangan.
            </AlertBanner>
          ) : (
            <AlertBanner variant="success">
              {applySuccessMsg ??
                "Kamu sudah melamar tantangan ini. Satu lamaran per tantangan."}
            </AlertBanner>
          )}

          <div className="rounded-[20px] border border-border bg-surface p-4">
            <p className="text-xs font-bold uppercase tracking-wider text-muted">
              Detail tugas
            </p>
            <p className="mt-1.5 text-sm leading-relaxed text-ink">
              {challenge.instructions}
            </p>
            {challenge.guidebookUrl && (
              <div className="mt-3 border-t border-border pt-3">
                <p className="text-xs text-muted">
                  Untuk panduan lengkap dan ketentuan soal, buka tautan berikut:
                </p>
                <a
                  href={challenge.guidebookUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-1 inline-flex items-center gap-1.5 text-sm font-semibold text-grass-dark hover:underline"
                >
                  <span>Guidebook Soal Tugas</span>
                  <span aria-hidden="true">↗</span>
                </a>
              </div>
            )}
          </div>

          {status === "NOT_APPLIED" && (
            <div className="flex flex-col gap-3 pt-1">
              {applyError && (
                <AlertBanner variant="error">{applyError}</AlertBanner>
              )}
              <Button
                variant="primary"
                fullWidth
                isLoading={isApplying}
                loadingText="Memproses lamaran..."
                onClick={handleApply}
              >
                Lamar Tantangan →
              </Button>
            </div>
          )}

          {status === "APPLIED" && challenge.application && (
            <SubmitWorkForm
              applicationId={challenge.application.id}
              onSuccess={handleSubmissionSuccess}
            />
          )}
        </>
      )}
    </Card>
  );
}
