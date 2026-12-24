"use client";

import React, { useState } from "react";
import { ApiClientError } from "@/lib/api-client";
import { candidateChallengeApi } from "@/lib/candidate-api";
import type { SubmitWorkResponseData } from "@/types/api";
import { AlertBanner } from "@/components/ui/AlertBanner";
import { Button } from "@/components/ui/Button";
import { Chip } from "@/components/ui/Chip";
import { SendIcon } from "@/components/ui/Icons";
import { Input } from "@/components/ui/Input";
import { Textarea } from "@/components/ui/Textarea";

interface SubmitWorkFormProps {
  applicationId: string;
  stageId: string;
  onSuccess: (submission: SubmitWorkResponseData) => void;
}

const MAX_URL_LENGTH = 2048;
const MAX_SUMMARY_LENGTH = 1000;

function isHttpUrl(value: string) {
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

export function SubmitWorkForm({
  applicationId,
  stageId,
  onSuccess,
}: SubmitWorkFormProps) {
  const [repositoryUrl, setRepositoryUrl] = useState("");
  const [summary, setSummary] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [errors, setErrors] = useState<{ url?: string; summary?: string }>({});

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isLoading) return;

    const url = repositoryUrl.trim();
    const text = summary.trim();
    const nextErrors = {
      url:
        isHttpUrl(url) && url.length <= MAX_URL_LENGTH
          ? undefined
          : "Masukkan tautan repositori yang valid, diawali https://",
      summary: text ? undefined : "Ringkasan singkat wajib diisi.",
    };
    setErrors(nextErrors);
    setErrorMessage(null);
    if (nextErrors.url || nextErrors.summary) return;

    setIsLoading(true);
    try {
      onSuccess(
        await candidateChallengeApi.submit(applicationId, {
          stageId,
          repositoryUrl: url,
          summary: text,
        })
      );
    } catch (error) {
      setErrorMessage(
        error instanceof ApiClientError && error.status === 409
          ? `${error.message} Muat ulang halaman untuk melihat status terbaru.`
          : "Gagal mengirim karya. Coba lagi."
      );
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
      <Input
        label="Tautan repositori"
        type="url"
        name="repositoryUrl"
        placeholder="https://github.com/username/repositori"
        maxLength={MAX_URL_LENGTH}
        value={repositoryUrl}
        onChange={(event) => {
          setRepositoryUrl(event.target.value);
          setErrors((prev) => ({ ...prev, url: undefined }));
        }}
        error={errors.url}
        readOnly={isLoading}
      />
      <Textarea
        label="Ringkasan singkat"
        name="summary"
        rows={3}
        maxLength={MAX_SUMMARY_LENGTH}
        placeholder="Jelaskan singkat apa yang kamu bangun"
        value={summary}
        onChange={(event) => {
          setSummary(event.target.value);
          setErrors((prev) => ({ ...prev, summary: undefined }));
        }}
        error={errors.summary}
        hint={`${summary.length} / ${MAX_SUMMARY_LENGTH} karakter`}
        readOnly={isLoading}
      />
      {errorMessage && <AlertBanner>{errorMessage}</AlertBanner>}
      <div className="flex justify-end">
        {isLoading ? (
          <span role="status">
            <Chip className="px-4 py-2">Mengirim…</Chip>
          </span>
        ) : (
          <Button type="submit">
            <span className="inline-flex items-center gap-2">
              <SendIcon />
              Kirim karya
            </span>
          </Button>
        )}
      </div>
    </form>
  );
}
