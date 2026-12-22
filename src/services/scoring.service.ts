export interface CriterionScore {
  score: number;
  weight: number;
  minimumScore: number;
}

/**
 * Rounds a non-negative number to 1 decimal place using half-up semantics.
 */
export function roundHalfUpOneDecimal(value: number): number {
  return Math.floor(value * 10 + 0.5 + 1e-12) / 10;
}

/**
 * Pure weighted scoring function per Milestone 2 specification:
 * Total Score = sum((score / 5) * weight), rounded half-up to 1 decimal after summation.
 */
export function calculateWeightedScore(criteria: CriterionScore[]): number {
  const total = criteria.reduce(
    (sum, item) => sum + (item.score / 5) * item.weight,
    0
  );
  return roundHalfUpOneDecimal(total);
}
