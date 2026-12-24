"use client";

import React, { useState } from "react";
import { ApiClientError } from "@/lib/api-client";
import { challengeApi, type ServerChallenge } from "@/lib/challenge-api";
import { AlertBanner } from "@/components/ui/AlertBanner";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Chip } from "@/components/ui/Chip";
import { Input } from "@/components/ui/Input";
import { Textarea } from "@/components/ui/Textarea";
import { StageEditor } from "@/components/recruiter/StageEditor";
import {
  LIMITS,
  MAX_STAGES,
  emptyDraft,
  hasFormErrors,
  hasInvalidTotal,
  newStage,
  toDraft,
  toPayload,
  validateDraft,
  type ChallengeDraft,
  type ChallengeFormErrors,
  type StageDraft,
} from "@/components/recruiter/challengeFormUtils";

interface ChallengeFormProps {
  initial?: ServerChallenge;
  onSaved?: () => void;
  onReset?: () => void;
}

type SaveState =
  | { status: "idle" | "saving" | "saved" }
  | { status: "error"; message: string };

const NO_ERRORS: ChallengeFormErrors = { stages: {} };

export function ChallengeForm({
  initial,
  onSaved,
  onReset,
}: ChallengeFormProps) {
  const [draft, setDraft] = useState<ChallengeDraft>(() =>
    initial ? toDraft(initial) : emptyDraft()
  );
  const [saved, setSaved] = useState({
    challengeId: initial?.id,
    stageIds: initial?.stages.map((stage) => stage.id) ?? [],
    orderLocked: initial?.isStageOrderLocked ?? false,
  });
  const [openKeys, setOpenKeys] = useState<string[]>(() => [
    draft.stages[0]?.key,
  ]);
  const [errors, setErrors] = useState<ChallengeFormErrors>(NO_ERRORS);
  const [save, setSave] = useState<SaveState>({ status: "idle" });

  const isSaving = save.status === "saving";
  const isEditing = Boolean(saved.challengeId);

  function update(next: Partial<ChallengeDraft>) {
    setDraft((current) => ({ ...current, ...next }));
    setSave({ status: "idle" });
    setErrors(NO_ERRORS);
  }

  function updateStage(next: StageDraft) {
    update({
      stages: draft.stages.map((stage) =>
        stage.key === next.key ? next : stage
      ),
    });
  }

  function moveStage(index: number, offset: -1 | 1) {
    const stages = [...draft.stages];
    [stages[index], stages[index + offset]] = [
      stages[index + offset],
      stages[index],
    ];
    update({ stages });
  }

  function addStage() {
    const stage = newStage();
    update({ stages: [...draft.stages, stage] });
    setOpenKeys((keys) => [...keys, stage.key]);
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSaving) return;

    const nextErrors = validateDraft(draft);
    setErrors(nextErrors);
    if (hasFormErrors(nextErrors)) {
      setOpenKeys((keys) => [...keys, ...Object.keys(nextErrors.stages)]);
      setSave({
        status: "error",
        message: "Periksa lagi kolom yang ditandai.",
      });
      return;
    }

    setSave({ status: "saving" });
    try {
      const payload = toPayload(draft, saved.stageIds);
      const result = saved.challengeId
        ? await challengeApi.update(saved.challengeId, payload)
        : await challengeApi.create(payload);
      const nextDraft = toDraft(result);
      setOpenKeys(
        nextDraft.stages
          .filter((_, index) => openKeys.includes(draft.stages[index]?.key))
          .map((stage) => stage.key)
      );
      setDraft(nextDraft);
      setSaved({
        challengeId: result.id,
        stageIds: result.stages.map((stage) => stage.id),
        orderLocked: result.isStageOrderLocked ?? false,
      });
      setSave({ status: "saved" });
      onSaved?.();
    } catch (error) {
      setSave({
        status: "error",
        message:
          error instanceof ApiClientError && error.status < 500
            ? error.message
            : "Gagal menyimpan tantangan. Coba lagi.",
      });
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
      <div>
        <h1 className="font-display text-3xl font-bold text-ink sm:text-4xl">
          {isEditing ? "Ubah tantangan" : "Buat tantangan"}
        </h1>
        <p className="mt-1 text-sm text-muted">
          Tantangan hanya dapat dilihat dan dikelola olehmu.
        </p>
      </div>

      <Card className="flex flex-col gap-4">
        <h2 className="font-display text-2xl font-bold text-ink">
          Informasi tantangan
        </h2>
        <Input
          label="Judul tantangan"
          maxLength={LIMITS.title}
          placeholder="Contoh: REST API Layanan Antrean Klinik"
          value={draft.title}
          onChange={(event) => update({ title: event.target.value })}
          error={errors.title}
          disabled={isSaving}
        />
        <Input
          label="Posisi yang dituju"
          maxLength={LIMITS.position}
          placeholder="Contoh: Backend Engineer (Entry Level)"
          value={draft.position}
          onChange={(event) => update({ position: event.target.value })}
          error={errors.position}
          disabled={isSaving}
        />
        <Textarea
          label="Deskripsi"
          rows={3}
          maxLength={LIMITS.description}
          value={draft.description}
          onChange={(event) => update({ description: event.target.value })}
          error={errors.description}
          disabled={isSaving}
        />
      </Card>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-display text-2xl font-bold text-ink">
          Tahap seleksi
        </h2>
        {saved.orderLocked && <Chip>Urutan tahap terkunci</Chip>}
      </div>
      {saved.orderLocked && (
        <p className="-mt-2 text-xs text-muted">
          Sudah ada pelamar, jadi tahap tidak bisa ditambah, dihapus, atau
          diurutkan ulang.
        </p>
      )}

      {draft.stages.map((stage, index) => (
        <StageEditor
          key={stage.key}
          index={index}
          total={draft.stages.length}
          stage={stage}
          errors={errors.stages[stage.key]}
          isOpen={openKeys.includes(stage.key)}
          orderLocked={saved.orderLocked}
          disabled={isSaving}
          onToggle={() =>
            setOpenKeys((keys) =>
              keys.includes(stage.key)
                ? keys.filter((key) => key !== stage.key)
                : [...keys, stage.key]
            )
          }
          onChange={updateStage}
          onMove={(offset) => moveStage(index, offset)}
          onRemove={() =>
            update({
              stages: draft.stages.filter((item) => item.key !== stage.key),
            })
          }
        />
      ))}

      <div>
        <Button
          variant="secondary"
          onClick={addStage}
          disabled={
            isSaving || saved.orderLocked || draft.stages.length >= MAX_STAGES
          }
        >
          + Tambah tahap
        </Button>
      </div>

      {save.status === "error" && <AlertBanner>{save.message}</AlertBanner>}
      {save.status === "saved" && (
        <AlertBanner variant="success">
          Tantangan berhasil disimpan.
        </AlertBanner>
      )}

      <div className="flex flex-wrap justify-end gap-3">
        {onReset && isEditing && !isSaving && (
          <Button variant="secondary" onClick={onReset}>
            Buat tantangan baru
          </Button>
        )}
        {save.status === "saved" ? null : isSaving ? (
          <span role="status">
            <Chip className="px-4 py-2">Menyimpan…</Chip>
          </span>
        ) : (
          <Button type="submit" disabled={hasInvalidTotal(draft.stages)}>
            Simpan tantangan
          </Button>
        )}
      </div>
    </form>
  );
}
