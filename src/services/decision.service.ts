import type { CriterionScore } from "./scoring.service";

export interface DecisionEvaluation {
  passed: boolean;
  meetsThreshold: boolean;
  meetsMinimum: boolean;
}

export type QualitativeFeedbackLabel =
  | "Sangat Baik"
  | "Baik"
  | "Cukup"
  | "Kurang";

/**
 * Pure decision evaluation per Milestone 2 specification:
 * Candidate passes if totalScore >= passingThreshold AND every criterion score >= minimumScore.
 */
export function evaluateDecision(
  totalScore: number,
  passingThreshold: number,
  criteria: CriterionScore[]
): DecisionEvaluation {
  const meetsThreshold = totalScore >= passingThreshold;
  const meetsMinimum = criteria.every(
    (item) => item.score >= item.minimumScore
  );

  return {
    passed: meetsThreshold && meetsMinimum,
    meetsThreshold,
    meetsMinimum,
  };
}

export function mapScoreToFeedbackLabel(score: number): QualitativeFeedbackLabel {
  if (score >= 5) return "Sangat Baik";
  if (score === 4) return "Baik";
  if (score === 3) return "Cukup";
  return "Kurang";
}
