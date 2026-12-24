import type {
  ChallengePayload,
  CriterionPayload,
  ServerChallenge,
  StagePayload,
} from "@/lib/challenge-api";

export interface CriterionDraft {
  key: string;
  id?: string;
  name: string;
  weight: string;
  minimumScore: string;
}

export interface StageDraft {
  key: string;
  id?: string;
  name: string;
  instructions: string;
  passingThreshold: string;
  rubricLocked: boolean;
  criteria: CriterionDraft[];
}

export interface ChallengeDraft {
  title: string;
  position: string;
  description: string;
  stages: StageDraft[];
}

export type CriterionField = "name" | "weight" | "minimumScore";
export type StageField = "name" | "instructions" | "passingThreshold";

export interface StageErrors {
  name?: string;
  instructions?: string;
  passingThreshold?: string;
  criteria?: string;
  rows: Record<string, Partial<Record<CriterionField, string>>>;
}

export interface ChallengeFormErrors {
  title?: string;
  position?: string;
  description?: string;
  stages: Record<string, StageErrors>;
}

export const MIN_CRITERIA = 2;
export const MAX_CRITERIA = 50;
export const MAX_STAGES = 20;
export const REQUIRED_TOTAL_WEIGHT = 100;

export const LIMITS = {
  title: 150,
  position: 100,
  description: 5000,
  stageName: 150,
  instructions: 10000,
  criterionName: 150,
};

let keySequence = 0;

function nextKey() {
  keySequence += 1;
  return `draft-${keySequence}`;
}

export function newCriterion(): CriterionDraft {
  return { key: nextKey(), name: "", weight: "", minimumScore: "3" };
}

export function newStage(name = ""): StageDraft {
  return {
    key: nextKey(),
    name,
    instructions: "",
    passingThreshold: "70",
    rubricLocked: false,
    criteria: [newCriterion(), newCriterion()],
  };
}

export function emptyDraft(): ChallengeDraft {
  return {
    title: "",
    position: "",
    description: "",
    stages: [newStage("Penyaringan")],
  };
}

export function toDraft(challenge: ServerChallenge): ChallengeDraft {
  return {
    title: challenge.title,
    position: challenge.position,
    description: challenge.description,
    stages: challenge.stages.map((stage) => ({
      key: stage.id,
      id: stage.id,
      name: stage.name,
      instructions: stage.instructions,
      passingThreshold: String(stage.passingThreshold),
      rubricLocked: stage.isRubricLocked,
      criteria: stage.criteria.map((criterion) => ({
        key: criterion.id,
        id: criterion.id,
        name: criterion.name,
        weight: String(criterion.weight),
        minimumScore: String(criterion.minimumScore),
      })),
    })),
  };
}

function parseInteger(value: string): number | null {
  return /^\d+$/.test(value.trim()) ? Number(value) : null;
}

function parseThreshold(value: string): number | null {
  const normalized = value.trim().replace(",", ".");
  if (!/^\d{1,3}(\.\d{1,2})?$/.test(normalized)) return null;
  const parsed = Number(normalized);
  return parsed <= 100 ? parsed : null;
}

export function sumWeights(criteria: CriterionDraft[]): number {
  return criteria.reduce(
    (sum, item) => sum + (parseInteger(item.weight) ?? 0),
    0
  );
}

export function hasInvalidTotal(stages: StageDraft[]): boolean {
  return stages.some(
    (stage) =>
      !stage.rubricLocked &&
      sumWeights(stage.criteria) !== REQUIRED_TOTAL_WEIGHT
  );
}

function textError(value: string, label: string, max: number) {
  const length = value.trim().length;
  return length >= 1 && length <= max
    ? undefined
    : `${label} wajib diisi (maksimal ${max} karakter).`;
}

export function validateDraft(draft: ChallengeDraft): ChallengeFormErrors {
  const errors: ChallengeFormErrors = {
    title: textError(draft.title, "Judul", LIMITS.title),
    position: textError(draft.position, "Posisi", LIMITS.position),
    description: textError(draft.description, "Deskripsi", LIMITS.description),
    stages: {},
  };

  for (const stage of draft.stages) {
    const stageErrors: StageErrors = {
      name: textError(stage.name, "Nama tahap", LIMITS.stageName),
      instructions: textError(
        stage.instructions,
        "Instruksi tugas",
        LIMITS.instructions
      ),
      rows: {},
    };

    if (!stage.rubricLocked) {
      if (parseThreshold(stage.passingThreshold) === null) {
        stageErrors.passingThreshold = "Isi angka 0–100.";
      }
      if (stage.criteria.length < MIN_CRITERIA) {
        stageErrors.criteria = `Minimal ${MIN_CRITERIA} kriteria.`;
      }
      for (const criterion of stage.criteria) {
        const rowErrors: StageErrors["rows"][string] = {};
        const nameError = textError(
          criterion.name,
          "Nama kriteria",
          LIMITS.criterionName
        );
        const weight = parseInteger(criterion.weight);
        const minimum = parseInteger(criterion.minimumScore);
        if (nameError) rowErrors.name = nameError;
        if (weight === null || weight < 1 || weight > 100) {
          rowErrors.weight = "Bobot harus bilangan bulat 1–100.";
        }
        if (minimum === null || minimum < 1 || minimum > 5) {
          rowErrors.minimumScore = "Min. score harus 1–5.";
        }
        if (Object.keys(rowErrors).length > 0) {
          stageErrors.rows[criterion.key] = rowErrors;
        }
      }
    }

    if (hasStageError(stageErrors)) errors.stages[stage.key] = stageErrors;
  }

  return errors;
}

function hasStageError(errors: StageErrors): boolean {
  return Boolean(
    errors.name ||
      errors.instructions ||
      errors.passingThreshold ||
      errors.criteria ||
      Object.keys(errors.rows).length > 0
  );
}

export function hasFormErrors(errors: ChallengeFormErrors): boolean {
  return Boolean(
    errors.title ||
      errors.position ||
      errors.description ||
      Object.keys(errors.stages).length > 0
  );
}

function toCriterionPayload(criterion: CriterionDraft): CriterionPayload {
  return {
    ...(criterion.id ? { id: criterion.id } : {}),
    name: criterion.name.trim(),
    weight: Number(criterion.weight),
    minimumScore: Number(criterion.minimumScore),
  };
}

function toStagePayload(stage: StageDraft, index: number): StagePayload {
  const base = {
    ...(stage.id ? { id: stage.id } : {}),
    name: stage.name.trim(),
    order: index + 1,
    instructions: stage.instructions.trim(),
  };
  if (stage.rubricLocked) return base;
  return {
    ...base,
    passingThreshold: parseThreshold(stage.passingThreshold) ?? 0,
    criteria: stage.criteria.map(toCriterionPayload),
  };
}

export function toPayload(
  draft: ChallengeDraft,
  savedStageIds: string[]
): ChallengePayload {
  const keptIds = new Set(draft.stages.map((stage) => stage.id));
  const removeStageIds = savedStageIds.filter((id) => !keptIds.has(id));
  return {
    title: draft.title.trim(),
    position: draft.position.trim(),
    description: draft.description.trim(),
    stages: draft.stages.map(toStagePayload),
    ...(removeStageIds.length > 0 ? { removeStageIds } : {}),
  };
}
