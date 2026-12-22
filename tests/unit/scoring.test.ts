import { describe, expect, it } from "vitest";
import {
  calculateWeightedScore,
  roundHalfUpOneDecimal,
} from "../../src/services/scoring.service";

describe("Weighted Scoring (UT-01, UT-02, UT-07)", () => {
  it("UT-01: calculates weighted score of 86 per Milestone 2 example", () => {
    const criteria = [
      { score: 5, weight: 30, minimumScore: 3 },
      { score: 4, weight: 30, minimumScore: 3 },
      { score: 4, weight: 25, minimumScore: 3 },
      { score: 4, weight: 15, minimumScore: 3 },
    ];

    expect(calculateWeightedScore(criteria)).toBe(86);
  });

  it("UT-02: returns 100 when all criteria receive score 5", () => {
    const criteria = [
      { score: 5, weight: 40, minimumScore: 3 },
      { score: 5, weight: 35, minimumScore: 3 },
      { score: 5, weight: 25, minimumScore: 3 },
    ];

    expect(calculateWeightedScore(criteria)).toBe(100);
  });

  it("UT-07: rounds consistently to 1 decimal using half-up after summation", () => {
    const criteria = [
      { score: 4, weight: 33, minimumScore: 3 },
      { score: 3, weight: 33, minimumScore: 3 },
      { score: 5, weight: 34, minimumScore: 3 },
    ];

    // 4/5*33 + 3/5*33 + 5/5*34 = 26.4 + 19.8 + 34 = 80.2
    expect(calculateWeightedScore(criteria)).toBe(80.2);
    expect(roundHalfUpOneDecimal(80.25)).toBe(80.3);
    expect(roundHalfUpOneDecimal(80.24)).toBe(80.2);
  });
});
