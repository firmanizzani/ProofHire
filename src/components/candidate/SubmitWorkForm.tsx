"use client";

import React, { useState } from "react";
import { ApiClientError, candidateApi } from "@/lib/api-client";
import type { CandidateSubmission } from "@/types/challenge";
import { AlertBanner } from "@/components/ui/AlertBanner";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Textarea } from "@/components/ui/Textarea";

interface SubmitWorkFormProps {
  applicationId: string;
  onSuccess: (submission: CandidateSubmission) => void;
}

const MAX_SUMMARY_LENGTH = 1000;

export function SubmitWorkForm({
  applicationId,
  onSuccess,
}: SubmitWorkFormProps) {
  const [repositoryUrl, setRepositoryUrl] = useState("");
  const [summary, setSummary] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [repoError, setRepoError] = useState<string | undefined>(undefined);
  const [summaryError, setSummaryError] = useState<string | undefined>(
    undefined
  );

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage(null);
    setRepoError(undefined);
    setSummaryError(undefined);

    const trimmedUrl = repositoryUrl.trim();
    const trimmedSummary = summary.trim();

    if (!trimmedUrl.startsWith("https://")) {
      const msg = "Gunakan tautan yang diawali https://";
      setRepoError(msg);
      setErrorMessage(
        "Pengiriman gagal. Tautan repository tidak valid. Isianmu masih tersimpan, perbaiki tautan lalu coba lagi."
      );
      return;
    }

    if (trimmedSummary.length < 1 || trimmedSummary.length > MAX_SUMMARY_LENGTH) {
      const msg = `Ringkasan karya wajib diisi (1–${MAX_SUMMARY_LENGTH} karakter).`;
      setSummaryError(msg);
      setErrorMessage(msg);
      return;
    }

    setIsLoading(true);
    try {
      const submission = await candidateApi.submitWork(applicationId, {
        repositoryUrl: trimmedUrl,
        summary: trimmedSummary,
      });
      onSuccess(submission);
    } catch (error) {
      if (error instanceof ApiClientError) {
        setErrorMessage(error.message);
        if (error.code === "INVALID_REPOSITORY_URL") {
          setRepoError("Gunakan tautan yang diawali https://");
        }
      } else {
        setErrorMessage(
          "Gagal mengirim karya. Isianmu masih tersimpan, silakan coba lagi."
        );
      }
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
      {errorMessage && <AlertBanner variant="error">{errorMessage}</AlertBanner>}

      <Input
        label="Tautan repository"
        type="url"
        name="repositoryUrl"
        placeholder="https://github.com/username/nama-proyek"
        value={repositoryUrl}
        onChange={(e) => {
          setRepositoryUrl(e.target.value);
          if (repoError) setRepoError(undefined);
        }}
        error={repoError}
        disabled={isLoading}
        required
      />

      <div className="flex flex-col gap-1">
        <Textarea
          label="Ringkasan karya"
          name="summary"
          rows={5}
          maxLength={MAX_SUMMARY_LENGTH}
          placeholder="Ceritakan pendekatan, teknologi yang dipakai, dan hal yang ingin kamu tunjukkan…"
          value={summary}
          onChange={(e) => {
            setSummary(e.target.value);
            if (summaryError) setSummaryError(undefined);
          }}
          error={summaryError}
          disabled={isLoading}
          required
        />
        <p className="text-right text-xs text-muted">
          {summary.length} / {MAX_SUMMARY_LENGTH} karakter
        </p>
      </div>

      <div className="flex flex-col items-end gap-2 pt-1">
        <Button
          type="submit"
          variant="primary"
          isLoading={isLoading}
          loadingText="Mengirim karya..."
        >
          Kirim Karya →
        </Button>
        {isLoading && (
          <p className="text-xs text-muted">
            Mohon tunggu, jangan tutup halaman ini.
          </p>
        )}
      </div>
    </form>
  );
}
