"use client";

import React from "react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Chip } from "@/components/ui/Chip";
import {
  ArrowDownIcon,
  ArrowUpIcon,
  ChevronDownIcon,
  LockIcon,
  TrashIcon,
} from "@/components/ui/Icons";
import { Input } from "@/components/ui/Input";
import { Textarea } from "@/components/ui/Textarea";
import { CriterionRow } from "@/components/recruiter/CriterionRow";
import { WeightMeter } from "@/components/recruiter/WeightMeter";
import {
  LIMITS,
  MAX_CRITERIA,
  MIN_CRITERIA,
  REQUIRED_TOTAL_WEIGHT,
  newCriterion,
  sumWeights,
  type CriterionField,
  type StageDraft,
  type StageErrors,
  type StageField,
} from "@/components/recruiter/challengeFormUtils";

interface StageEditorProps {
  index: number;
  total: number;
  stage: StageDraft;
  errors?: StageErrors;
  isOpen: boolean;
  orderLocked: boolean;
  disabled: boolean;
  onToggle: () => void;
  onChange: (stage: StageDraft) => void;
  onMove: (offset: -1 | 1) => void;
  onRemove: () => void;
}

function IconButton({
  label,
  disabled,
  expanded,
  onClick,
  children,
}: {
  label: string;
  disabled?: boolean;
  expanded?: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      aria-expanded={expanded}
      disabled={disabled}
      onClick={onClick}
      className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl text-muted hover:bg-cream/60 hover:text-ink focus-visible:outline-2 focus-visible:outline-grass disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent"
    >
      {children}
    </button>
  );
}

export function StageEditor({
  index,
  total,
  stage,
  errors,
  isOpen,
  orderLocked,
  disabled,
  onToggle,
  onChange,
  onMove,
  onRemove,
}: StageEditorProps) {
  const weight = sumWeights(stage.criteria);
  const weightInvalid =
    !stage.rubricLocked && weight !== REQUIRED_TOTAL_WEIGHT;
  const title = stage.name.trim() || `Tahap ${index + 1}`;

  function setField(field: StageField, value: string) {
    onChange({ ...stage, [field]: value });
  }

  function setCriterion(key: string, field: CriterionField, value: string) {
    onChange({
      ...stage,
      criteria: stage.criteria.map((item) =>
        item.key === key ? { ...item, [field]: value } : item
      ),
    });
  }

  return (
    <Card
      className={`${isOpen ? "" : "p-5!"} ${errors ? "border-danger!" : ""}`}
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-grass-dark text-xs font-bold text-card">
            {index + 1}
          </span>
          <div className="min-w-0">
            <h3 className="break-words text-sm font-semibold text-ink">
              {title}
            </h3>
            {!isOpen && (
              <p className="text-xs text-muted">
                {stage.criteria.length} kriteria · Ambang lulus{" "}
                {stage.passingThreshold || "-"}
                {weightInvalid && (
                  <span className="text-danger"> · Total bobot {weight}%</span>
                )}
              </p>
            )}
          </div>
        </div>
        <div className="ml-auto flex items-center gap-1">
          {stage.rubricLocked && (
            <Chip className="gap-1.5">
              <LockIcon size={12} />
              Rubrik terkunci
            </Chip>
          )}
          <IconButton
            label={`Naikkan tahap ${title}`}
            disabled={disabled || orderLocked || index === 0}
            onClick={() => onMove(-1)}
          >
            <ArrowUpIcon />
          </IconButton>
          <IconButton
            label={`Turunkan tahap ${title}`}
            disabled={disabled || orderLocked || index === total - 1}
            onClick={() => onMove(1)}
          >
            <ArrowDownIcon />
          </IconButton>
          <IconButton
            label={`Hapus tahap ${title}`}
            disabled={
              disabled || orderLocked || stage.rubricLocked || total === 1
            }
            onClick={onRemove}
          >
            <TrashIcon />
          </IconButton>
          <IconButton
            label={`${isOpen ? "Tutup" : "Buka"} tahap ${title}`}
            expanded={isOpen}
            onClick={onToggle}
          >
            <ChevronDownIcon className={isOpen ? "rotate-180" : ""} />
          </IconButton>
        </div>
      </div>

      {isOpen && (
        <div className="mt-4 flex flex-col gap-4">
          <Input
            label="Nama tahap"
            maxLength={LIMITS.stageName}
            value={stage.name}
            onChange={(event) => setField("name", event.target.value)}
            error={errors?.name}
            disabled={disabled}
          />
          <Textarea
            label="Instruksi tugas"
            rows={4}
            maxLength={LIMITS.instructions}
            value={stage.instructions}
            onChange={(event) => setField("instructions", event.target.value)}
            error={errors?.instructions}
            disabled={disabled}
          />
          <div className="max-w-40">
            <Input
              label="Passing threshold"
              suffix="/100"
              inputMode="decimal"
              value={stage.passingThreshold}
              onChange={(event) =>
                setField(
                  "passingThreshold",
                  event.target.value.replace(/[^\d.,]/g, "").slice(0, 6)
                )
              }
              error={errors?.passingThreshold}
              disabled={disabled || stage.rubricLocked}
              className={`pr-12! ${
                stage.rubricLocked ? "disabled:bg-cream disabled:text-muted" : ""
              }`}
            />
          </div>

          <fieldset className="flex min-w-0 flex-col gap-2">
            <legend className="mb-2 text-sm font-semibold text-ink">
              Rubrik penilaian
            </legend>
            <div
              aria-hidden="true"
              className="hidden grid-cols-[minmax(0,1fr)_105px_105px_40px] gap-2 text-xs text-muted sm:grid"
            >
              <span>Nama kriteria</span>
              <span>Bobot</span>
              <span>Min. score</span>
            </div>
            {stage.criteria.map((criterion, criterionIndex) => (
              <CriterionRow
                key={criterion.key}
                index={criterionIndex}
                row={criterion}
                weightInvalid={weightInvalid && criterion.weight !== ""}
                canRemove={stage.criteria.length > MIN_CRITERIA}
                locked={stage.rubricLocked}
                disabled={disabled}
                error={errors?.rows[criterion.key]}
                onChange={setCriterion}
                onRemove={(key) =>
                  onChange({
                    ...stage,
                    criteria: stage.criteria.filter((item) => item.key !== key),
                  })
                }
              />
            ))}
            {errors?.criteria && (
              <p className="text-xs font-medium text-danger">
                {errors.criteria}
              </p>
            )}
          </fieldset>

          {!stage.rubricLocked && (
            <div>
              <Button
                variant="secondary"
                disabled={disabled || stage.criteria.length >= MAX_CRITERIA}
                onClick={() =>
                  onChange({
                    ...stage,
                    criteria: [...stage.criteria, newCriterion()],
                  })
                }
              >
                + Tambah kriteria
              </Button>
            </div>
          )}

          <WeightMeter total={weight} />
        </div>
      )}
    </Card>
  );
}
