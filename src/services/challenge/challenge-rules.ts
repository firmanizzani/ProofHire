import { AppError } from "@/types/api";
import type {
  CreateStageInput,
  UpdateChallengeInput,
} from "@/validations/challenge";

/**
 * Aturan murni challenge multi-stage (tanpa akses database) agar validasi
 * rubrik dan penguncian dapat diuji langsung lewat Vitest.
 */

export interface CriterionState {
  id: string;
  name: string;
  weight: number;
  minimumScore: number;
}

export interface StageState {
  id: string;
  stageNumber: number;
  name: string;
  instructions: string;
  passingThreshold: number;
  rubricLocked: boolean;
  criteria: CriterionState[];
}

type CriterionInput = Omit<CriterionState, "id"> & { id?: string };

export interface StageUpdatePlan {
  id: string;
  data: {
    name?: string;
    instructions?: string;
    passingThreshold?: number;
  };
  criteria?: {
    removeIds: string[];
    update: CriterionState[];
    create: Omit<CriterionState, "id">[];
  };
}

export interface ChallengeStagePlan {
  removeStageIds: string[];
  updates: StageUpdatePlan[];
  creates: CreateStageInput[];
  /** Nomor akhir tahap lama; hanya terisi bila ada urutan yang berubah. */
  reorder: { id: string; stageNumber: number }[];
}

const REQUIRED_TOTAL_WEIGHT = 100;

export function assertTotalWeight(
  criteria: { weight: number }[],
  stageName: string
): void {
  const currentWeight = criteria.reduce((sum, item) => sum + item.weight, 0);
  if (currentWeight !== REQUIRED_TOTAL_WEIGHT) {
    throw new AppError(
      "INVALID_TOTAL_WEIGHT",
      `Total bobot pada tahap "${stageName}" harus tepat 100%.`,
      400,
      { stageName, currentWeight, requiredWeight: REQUIRED_TOTAL_WEIGHT }
    );
  }
}

/** Urutan harus unik dan berurutan 1..n karena transisi tahap bergantung padanya. */
export function assertStageOrder(orders: number[]): void {
  const isSequential = [...orders]
    .sort((a, b) => a - b)
    .every((order, index) => order === index + 1);
  if (!isSequential) {
    throw new AppError(
      "INVALID_STAGE_ORDER",
      "Urutan tahap harus unik dan berurutan mulai dari 1.",
      400,
      { orders }
    );
  }
}

function isRubricChanged(
  stage: StageState,
  threshold: number | undefined,
  criteria: CriterionInput[] | undefined
): boolean {
  if (threshold !== undefined && threshold !== stage.passingThreshold) {
    return true;
  }
  if (!criteria) return false;
  if (criteria.length !== stage.criteria.length) return true;

  const currentById = new Map(stage.criteria.map((item) => [item.id, item]));
  return criteria.some((item) => {
    const current = item.id ? currentById.get(item.id) : undefined;
    return (
      !current ||
      current.name !== item.name ||
      current.weight !== item.weight ||
      current.minimumScore !== item.minimumScore
    );
  });
}

function planCriteria(stage: StageState, criteria: CriterionInput[]) {
  const currentIds = new Set(stage.criteria.map((item) => item.id));
  const keptIds = new Set<string>();
  const update: CriterionState[] = [];
  const create: Omit<CriterionState, "id">[] = [];

  for (const { id, name, weight, minimumScore } of criteria) {
    if (id === undefined) {
      create.push({ name, weight, minimumScore });
      continue;
    }
    if (!currentIds.has(id) || keptIds.has(id)) {
      throw new AppError(
        "INVALID_CRITERIA",
        `Kriteria pada tahap "${stage.name}" tidak valid atau duplikat.`,
        400,
        { criterionId: id }
      );
    }
    keptIds.add(id);
    update.push({ id, name, weight, minimumScore });
  }

  return {
    removeIds: [...currentIds].filter((id) => !keptIds.has(id)),
    update,
    create,
  };
}

/**
 * Menyusun perubahan tahap dari body PATCH, atau melempar AppError bila
 * melanggar aturan. Nilai yang dikirim tetapi sama dengan yang tersimpan tidak
 * dianggap perubahan, sehingga form edit boleh mengirim data tahap utuh.
 */
export function planStageChanges(
  current: StageState[],
  input: Pick<UpdateChallengeInput, "stages" | "removeStageIds">,
  hasApplications: boolean
): ChallengeStagePlan {
  const stageById = new Map(current.map((stage) => [stage.id, stage]));
  const removeIds = new Set(input.removeStageIds ?? []);
  const patchedIds = new Set<string>();
  const updates: StageUpdatePlan[] = [];
  const creates: CreateStageInput[] = [];
  const finalOrder = new Map(
    current.map((stage) => [stage.id, stage.stageNumber])
  );

  const requireStage = (id: string): StageState => {
    const stage = stageById.get(id);
    if (!stage) {
      throw new AppError(
        "STAGE_NOT_FOUND",
        "Tahap tidak ditemukan pada tantangan ini.",
        404,
        { stageId: id }
      );
    }
    return stage;
  };

  const assertRubricUnlocked = (stage: StageState) => {
    if (stage.rubricLocked) {
      throw new AppError(
        "RUBRIC_LOCKED",
        `Rubrik tahap "${stage.name}" terkunci karena sudah ada penilaian.`,
        409,
        { stageId: stage.id }
      );
    }
  };

  for (const id of removeIds) {
    assertRubricUnlocked(requireStage(id));
    finalOrder.delete(id);
  }

  for (const patch of input.stages ?? []) {
    if (!("id" in patch)) {
      assertTotalWeight(patch.criteria, patch.name);
      creates.push(patch);
      continue;
    }

    const stage = requireStage(patch.id);
    if (patchedIds.has(stage.id) || removeIds.has(stage.id)) {
      throw new AppError(
        "VALIDATION_ERROR",
        "Satu tahap hanya boleh diubah sekali dan tidak boleh sekaligus dihapus.",
        400,
        { stageId: stage.id }
      );
    }
    patchedIds.add(stage.id);

    if (patch.order !== undefined) finalOrder.set(stage.id, patch.order);

    const update: StageUpdatePlan = {
      id: stage.id,
      data: { name: patch.name, instructions: patch.instructions },
    };
    if (isRubricChanged(stage, patch.passingThreshold, patch.criteria)) {
      assertRubricUnlocked(stage);
      update.data.passingThreshold = patch.passingThreshold;
      if (patch.criteria) {
        update.criteria = planCriteria(stage, patch.criteria);
        assertTotalWeight(patch.criteria, patch.name ?? stage.name);
      }
    }
    updates.push(update);
  }

  const orderChanged = current.some(
    (stage) =>
      finalOrder.has(stage.id) && finalOrder.get(stage.id) !== stage.stageNumber
  );
  const structureChanged =
    removeIds.size > 0 || creates.length > 0 || orderChanged;

  if (structureChanged) {
    if (hasApplications) {
      throw new AppError(
        "STAGE_ORDER_LOCKED",
        "Tahap tidak dapat ditambah, dihapus, atau diurutkan ulang karena sudah ada pelamar.",
        409
      );
    }
    if (finalOrder.size + creates.length === 0) {
      throw new AppError(
        "VALIDATION_ERROR",
        "Minimal harus ada 1 tahap.",
        400
      );
    }
    assertStageOrder([
      ...finalOrder.values(),
      ...creates.map((stage) => stage.order),
    ]);
  }

  return {
    removeStageIds: [...removeIds],
    updates,
    creates,
    reorder: orderChanged
      ? [...finalOrder].map(([id, stageNumber]) => ({ id, stageNumber }))
      : [],
  };
}
