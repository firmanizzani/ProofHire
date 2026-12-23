import { describe, expect, it } from "vitest";
import {
  evaluateDecision,
  mapScoreToFeedbackLabel,
} from "../../src/services/decision.service";
import { calculateWeightedScore } from "../../src/services/scoring.service";

describe("Decision Engine (UT-03 to UT-06)", () => {
  const criteriaTemplate = [
    { score: 4, weight: 30, minimumScore: 3 },
    { score: 4, weight: 30, minimumScore: 3 },
    { score: 4, weight: 25, minimumScore: 3 },
    { score: 4, weight: 15, minimumScore: 3 },
  ];

  it("UT-03: passes when total score is exactly at passing threshold and all minimums met", () => {
    const totalScore = calculateWeightedScore(criteriaTemplate); // 80
    const result = evaluateDecision(totalScore, 80, criteriaTemplate);

    expect(totalScore).toBe(80);
    expect(result).toEqual({
      passed: true,
      meetsThreshold: true,
      meetsMinimum: true,
    });
  });

  it("UT-04: fails when total score is below passing threshold", () => {
    const criteria = [
      { score: 4, weight: 40, minimumScore: 3 },
      { score: 4, weight: 35, minimumScore: 3 },
      { score: 3, weight: 25, minimumScore: 3 },
    ];
    const totalScore = calculateWeightedScore(criteria); // 75
    const result = evaluateDecision(totalScore, 80, criteria);

    expect(totalScore).toBe(75);
    expect(result).toEqual({
      passed: false,
      meetsThreshold: false,
      meetsMinimum: true,
    });
  });

  it("UT-05: fails when total score meets threshold but one criterion is below minimumScore", () => {
    const criteria = [
      { score: 5, weight: 50, minimumScore: 3 },
      { score: 5, weight: 25, minimumScore: 3 },
      { score: 2, weight: 25, minimumScore: 3 },
    ];
    const totalScore = calculateWeightedScore(criteria); // 85
    const result = evaluateDecision(totalScore, 80, criteria);

    expect(totalScore).toBe(85);
    expect(result).toEqual({
      passed: false,
      meetsThreshold: true,
      meetsMinimum: false,
    });
  });

  it("UT-06: passes when total score exceeds threshold and all criteria meet minimums", () => {
    const criteria = [
      { score: 5, weight: 30, minimumScore: 3 },
      { score: 4, weight: 30, minimumScore: 3 },
      { score: 4, weight: 25, minimumScore: 3 },
      { score: 4, weight: 15, minimumScore: 3 },
    ];
    const totalScore = calculateWeightedScore(criteria); // 86
    const result = evaluateDecision(totalScore, 80, criteria);

    expect(totalScore).toBe(86);
    expect(result).toEqual({
      passed: true,
      meetsThreshold: true,
      meetsMinimum: true,
    });
  });

  it("maps internal numeric scores to qualitative feedback labels", () => {
    expect(mapScoreToFeedbackLabel(5)).toBe("Sangat Baik");
    expect(mapScoreToFeedbackLabel(4)).toBe("Baik");
    expect(mapScoreToFeedbackLabel(3)).toBe("Cukup");
    expect(mapScoreToFeedbackLabel(2)).toBe("Kurang");
    expect(mapScoreToFeedbackLabel(1)).toBe("Kurang");
  });
});
