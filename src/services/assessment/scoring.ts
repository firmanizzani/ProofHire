import {
  AppError,
  AssessedCriterionScore,
  CriterionScoreInput,
} from "@/types/api";

export interface StageCriterion {
  id: string;
  name: string;
  weight: number;
}

export interface CalculatedAssessment {
  finalScore: number;
  scores: AssessedCriterionScore[];
}

/**
 * Rounds a non-negative number to 1 decimal place using half-up semantics.
 */
export function roundHalfUpOneDecimal(value: number): number {
  return Math.floor(value * 10 + 0.5 + 1e-12) / 10;
}

/**
 * Validates that every criterion in the stage is scored exactly once (1-5)
 * and calculates weighted criterion scores + final score per ProofHire spec:
 * finalScore = sum((score / 5) * weight), rounded half-up to 1 decimal after summation.
 */
export function calculateWeightedAssessment(
  stageCriteria: StageCriterion[],
  scoreInputs: CriterionScoreInput[]
): CalculatedAssessment {
  const criterionMap = new Map<string, StageCriterion>(
    stageCriteria.map((criterion) => [criterion.id, criterion])
  );
  const seenCriteria = new Set<string>();
  const scoreByCriterionId = new Map<string, number>();

  for (const item of scoreInputs) {
    if (!criterionMap.has(item.criterionId)) {
      throw new AppError(
        "INVALID_CRITERIA",
        "Terdapat kriteria yang tidak valid untuk tahap kiriman ini.",
        400,
        { criterionId: item.criterionId }
      );
    }

    if (seenCriteria.has(item.criterionId)) {
      throw new AppError(
        "INVALID_CRITERIA",
        "Setiap kriteria hanya boleh dinilai tepat satu kali.",
        400,
        { criterionId: item.criterionId }
      );
    }

    seenCriteria.add(item.criterionId);
    scoreByCriterionId.set(item.criterionId, item.score);
  }

  if (seenCriteria.size !== stageCriteria.length) {
    const missingCriterionIds = stageCriteria
      .filter((criterion) => !seenCriteria.has(criterion.id))
      .map((criterion) => criterion.id);

    throw new AppError(
      "INCOMPLETE_SCORES",
      "Semua kriteria tahap terkait harus dinilai.",
      400,
      { missingCriterionIds }
    );
  }

  let rawSum = 0;
  const scores: AssessedCriterionScore[] = stageCriteria.map((criterion) => {
    const score = scoreByCriterionId.get(criterion.id)!;
    const rawWeighted = (score * criterion.weight) / 5;
    rawSum += rawWeighted;

    return {
      criterionId: criterion.id,
      score,
      criterionName: criterion.name,
      weight: criterion.weight,
      weightedScore: roundHalfUpOneDecimal(rawWeighted),
    };
  });

  return {
    finalScore: roundHalfUpOneDecimal(rawSum),
    scores,
  };
}
