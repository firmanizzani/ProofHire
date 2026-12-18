"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ApiClientError } from "@/lib/api-client";
import { recruiterApi } from "@/lib/recruiter-api";
import type { CreatedChallenge } from "@/types/recruiter";
import { AlertBanner } from "@/components/ui/AlertBanner";
import { Button } from "@/components/ui/Button";
import { FeedbackCard } from "@/components/ui/FeedbackCard";
import { Input } from "@/components/ui/Input";
import { Panel } from "@/components/ui/Panel";
import { Select } from "@/components/ui/Select";
import { Textarea } from "@/components/ui/Textarea";
import { CriterionRow } from "@/components/recruiter/CriterionRow";
import { WeightMeter } from "@/components/recruiter/WeightMeter";
import {
  LIMITS,
  MIN_CRITERIA,
  POSITION_OPTIONS,
  REQUIRED_TOTAL_WEIGHT,
  hasAnyWeight,
  hasFormErrors,
  newRow,
  sumWeights,
  validateChallengeForm,
  weightMessage,
} from "@/components/recruiter/challengeFormUtils";
import type {
  ChallengeFormErrors,
  CriterionDraft,
} from "@/components/recruiter/challengeFormUtils";

function createInitialRows(): CriterionDraft[] {
  return [newRow(), newRow(), newRow()];
}

function ChecklistItem({ done, children }: { done: boolean; children: React.ReactNode }) {
  return (
    <li className="flex items-center gap-3 text-sm text-ink">
      <span
        aria-hidden="true"
        className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full ${
          done ? "bg-grass text-surface" : "border border-border bg-card text-transparent"
        }`}
      >
        <svg
          width="13"
          height="13"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="3.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <polyline points="20 6 9 17 4 12" />
        </svg>
      </span>
      <span className={done ? "text-ink" : "text-muted"}>{children}</span>
    </li>
  );
}

export function CreateChallengeForm() {
  const [title, setTitle] = useState("");
  const [position, setPosition] = useState("");
  const [description, setDescription] = useState("");
  const [instructions, setInstructions] = useState("");
  const [rows, setRows] = useState<CriterionDraft[]>(createInitialRows);
  const [errors, setErrors] = useState<ChallengeFormErrors>({ rows: {} });
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [created, setCreated] = useState<CreatedChallenge | null>(null);

  const total = sumWeights(rows);
  const isWeightValid = total === REQUIRED_TOTAL_WEIGHT;
  const weightDirty = hasAnyWeight(rows);
  const showWeightProblem = weightDirty && !isWeightValid;
  const filledCriteria = rows.filter(
    (row) => row.name.trim() !== "" && row.weight.trim() !== ""
  ).length;

  function resetForm() {
    setTitle("");
    setPosition("");
    setDescription("");
    setInstructions("");
    setRows(createInitialRows());
    setErrors({ rows: {} });
    setSubmitError(null);
    setCreated(null);
  }

  function handleRowChange(key: string, field: "name" | "weight", value: string) {
    setRows((prev) =>
      prev.map((row) => (row.key === key ? { ...row, [field]: value } : row))
    );
    setErrors((prev) => {
      if (!prev.rows[key]) return prev;
      const nextRows = { ...prev.rows };
      delete nextRows[key];
      return { ...prev, rows: nextRows };
    });
  }

  function handleAddRow() {
    setRows((prev) => [...prev, newRow()]);
  }

  function handleRemoveRow(key: string) {
    setRows((prev) =>
      prev.length <= MIN_CRITERIA ? prev : prev.filter((row) => row.key !== key)
    );
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isLoading) return;
    setSubmitError(null);

    const nextErrors = validateChallengeForm({
      title,
      position,
      description,
      instructions,
      criteria: rows,
    });
    setErrors(nextErrors);
    if (hasFormErrors(nextErrors)) {
      setSubmitError("Beberapa isian belum valid. Periksa kolom yang ditandai.");
      return;
    }

    setIsLoading(true);
    try {
      const result = await recruiterApi.createChallenge({
        title: title.trim(),
        position,
        description: description.trim(),
        instructions: instructions.trim(),
        criteria: rows.map((row) => ({
          name: row.name.trim(),
          weight: Number(row.weight),
        })),
      });
      setCreated(result);
    } catch (error) {
      setSubmitError(
        error instanceof ApiClientError
          ? error.message
          : "Gagal menyimpan tantangan. Isianmu masih tersimpan, silakan coba lagi."
      );
    } finally {
      setIsLoading(false);
    }
  }

  if (created) {
    return (
      <div className="max-w-2xl">
        <FeedbackCard
          variant="success"
          title="Tantangan tersimpan!"
          actions={
            <>
              <Link href="/recruiter/assessments">
                <Button variant="secondary">Lihat daftar tantangan</Button>
              </Link>
              <Button variant="ghost" onClick={resetForm}>
                Buat tantangan lain
              </Button>
            </>
          }
        >
          <p>
            {created.title} dan {created.stage.criteria.length} kriteria (total
            bobot {created.stage.totalWeight}%) tersimpan pada Tahap{" "}
            {created.stage.stageNumber}. Tantangan kini tampil untuk kandidat.
          </p>
        </FeedbackCard>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} noValidate>
      <h1 className="font-display text-3xl font-bold leading-tight text-ink sm:text-4xl">
        Susun <span className="text-grass-dark">tantangan</span> dan rubrik
        penilaian
      </h1>
      <p className="mt-3 text-sm text-muted">
        Isi instruksi tugas dan kriteria berbobot untuk satu tahap seleksi.
        Total bobot kriteria harus tepat 100%.
      </p>

      <div className="mt-8 grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
        <div className="flex flex-col gap-6 lg:col-span-8">
          <Panel>
            <h2 className="text-xl font-bold text-ink">Detail tantangan</h2>
            <p className="mt-1 text-xs text-muted">
              Informasi yang akan dilihat kandidat.
            </p>

            <div className="mt-5 flex flex-col gap-5">
              <Input
                label="Judul tantangan"
                name="title"
                value={title}
                onChange={(event) => {
                  setTitle(event.target.value);
                  if (errors.title) setErrors((p) => ({ ...p, title: undefined }));
                }}
                placeholder="Contoh: REST API Layanan Antrean Klinik"
                maxLength={LIMITS.title}
                error={errors.title}
                disabled={isLoading}
              />
              <Select
                label="Posisi"
                name="position"
                value={position}
                onChange={(event) => {
                  setPosition(event.target.value);
                  if (errors.position)
                    setErrors((p) => ({ ...p, position: undefined }));
                }}
                placeholder="Pilih posisi"
                options={POSITION_OPTIONS}
                error={errors.position}
                disabled={isLoading}
              />
              <Textarea
                label="Deskripsi singkat"
                name="description"
                rows={3}
                value={description}
                onChange={(event) => {
                  setDescription(event.target.value);
                  if (errors.description)
                    setErrors((p) => ({ ...p, description: undefined }));
                }}
                placeholder="Ringkasan tantangan yang tampil pada daftar kandidat."
                maxLength={LIMITS.description}
                error={errors.description}
                disabled={isLoading}
              />
              <Textarea
                label="Instruksi tugas"
                name="instructions"
                rows={5}
                value={instructions}
                onChange={(event) => {
                  setInstructions(event.target.value);
                  if (errors.instructions)
                    setErrors((p) => ({ ...p, instructions: undefined }));
                }}
                placeholder="Jelaskan apa yang harus dikerjakan dan dikumpulkan kandidat."
                maxLength={LIMITS.instructions}
                error={errors.instructions}
                disabled={isLoading}
              />
            </div>
          </Panel>

          <Panel invalid={showWeightProblem}>
            <h2 className="text-xl font-bold text-ink">Tahap dan rubrik</h2>
            <p className="mt-1 text-xs text-muted">
              Milestone 1 menjalankan satu tahap seleksi.
            </p>

            <div className="mt-4 flex items-center gap-3">
              <span className="inline-flex items-center rounded-full bg-grass px-3 py-1 text-xs font-bold text-surface">
                Tahap 1
              </span>
              <span className="text-sm font-medium text-ink">
                Pengiriman tautan repository
              </span>
            </div>

            {showWeightProblem && (
              <div className="mt-5">
                <AlertBanner variant="error">{weightMessage(total)}</AlertBanner>
              </div>
            )}

            <div className="mt-5 grid grid-cols-[minmax(0,1fr)_112px_48px] gap-3 text-xs font-semibold text-muted sm:grid-cols-[minmax(0,1fr)_130px_48px]">
              <span>Kriteria</span>
              <span>Bobot</span>
              <span />
            </div>

            <div className="mt-2 flex flex-col gap-3">
              {rows.map((row, index) => (
                <CriterionRow
                  key={row.key}
                  index={index}
                  row={row}
                  weightInvalid={showWeightProblem}
                  canRemove={rows.length > MIN_CRITERIA}
                  disabled={isLoading}
                  error={errors.rows[row.key]}
                  onChange={handleRowChange}
                  onRemove={handleRemoveRow}
                />
              ))}
            </div>

            {errors.criteria && (
              <p className="mt-3 text-xs font-medium text-danger">
                {errors.criteria}
              </p>
            )}

            <div className="mt-4">
              <Button
                variant="secondary"
                onClick={handleAddRow}
                disabled={isLoading}
              >
                + Tambah kriteria
              </Button>
            </div>

            <div className="mt-6">
              <WeightMeter total={total} isDirty={weightDirty} />
            </div>
          </Panel>
        </div>

        <aside className="lg:sticky lg:top-6 lg:col-span-4">
          <Panel>
            <h2 className="font-display text-2xl font-bold text-ink">
              Ringkasan
            </h2>

            <ul className="mt-5 flex flex-col gap-3.5">
              <ChecklistItem done={title.trim() !== "" && position !== ""}>
                Judul dan posisi terisi
              </ChecklistItem>
              <ChecklistItem done={instructions.trim() !== ""}>
                Instruksi tugas terisi
              </ChecklistItem>
              <ChecklistItem done={filledCriteria >= MIN_CRITERIA}>
                {filledCriteria} kriteria tersimpan pada Tahap 1
              </ChecklistItem>
              <ChecklistItem done={isWeightValid}>
                Total bobot tepat {REQUIRED_TOTAL_WEIGHT}%
              </ChecklistItem>
            </ul>

            <div className="mt-6">
              <WeightMeter total={total} isDirty={weightDirty} />
            </div>

            {submitError && (
              <div className="mt-5">
                <AlertBanner variant="error">{submitError}</AlertBanner>
              </div>
            )}

            <div className="mt-5 flex flex-col gap-2">
              <Button
                type="submit"
                fullWidth
                isLoading={isLoading}
                loadingText="Menyimpan tantangan..."
                disabled={!isWeightValid}
              >
                Simpan Tantangan
              </Button>
              {isLoading && (
                <p className="text-center text-xs text-muted">
                  Mohon tunggu, jangan tutup halaman ini.
                </p>
              )}
            </div>

            <p className="mt-4 text-xs leading-relaxed text-muted">
              Setelah disimpan, tantangan tidak dapat diubah atau dihapus pada
              Milestone 1.
            </p>
          </Panel>
        </aside>
      </div>
    </form>
  );
}
