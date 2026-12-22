import {
  calculateWeightedScore,
  roundHalfUpOneDecimal,
} from "@/services/scoring.service";
import {
  AppError,
  AssessedCriterionScore,
  CriterionScoreInput,
} from "@/types/api";

export interface StageCriterion {
  id: string;
  name: string;
  weight: number;
  minimumScore: number;
}

export interface CalculatedAssessment {
  finalScore: number;
  scores: AssessedCriterionScore[];
}

export { roundHalfUpOneDecimal };

/**
 * Validates that every criterion in the stage is scored exactly once (1-5)
 * and calculates weighted criterion scores + final score.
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

  const finalScore = calculateWeightedScore(
    stageCriteria.map((criterion) => ({
      score: scoreByCriterionId.get(criterion.id)!,
      weight: criterion.weight,
      minimumScore: criterion.minimumScore,
    }))
  );

  const scores: AssessedCriterionScore[] = stageCriteria.map((criterion) => {
    const score = scoreByCriterionId.get(criterion.id)!;
    return {
      criterionId: criterion.id,
      score,
      criterionName: criterion.name,
      weight: criterion.weight,
      weightedScore: roundHalfUpOneDecimal((score * criterion.weight) / 5),
    };
  });

  return {
    finalScore,
    scores,
  };
}
