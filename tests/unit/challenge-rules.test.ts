import { describe, expect, it } from "vitest";
import {
  assertStageOrder,
  assertTotalWeight,
  planStageChanges,
  type StageState,
} from "../../src/services/challenge/challenge-rules";
import {
  createChallengeSchema,
  updateChallengeSchema,
} from "../../src/validations/challenge";

function buildStage(
  key: number,
  overrides: Partial<StageState> = {}
): StageState {
  return {
    id: `stage-${key}`,
    stageNumber: key,
    name: `Tahap ${key}`,
    instructions: "Instruksi",
    passingThreshold: 70,
    rubricLocked: false,
    criteria: [
      { id: `c${key}-1`, name: "API Design", weight: 60, minimumScore: 3 },
      { id: `c${key}-2`, name: "Documentation", weight: 40, minimumScore: 3 },
    ],
    ...overrides,
  };
}

const newStage = (order: number) => ({
  name: "Tahap Baru",
  order,
  instructions: "Instruksi",
  passingThreshold: 75,
  criteria: [
    { name: "A", weight: 50, minimumScore: 3 },
    { name: "B", weight: 50, minimumScore: 3 },
  ],
});

const errorCode = (run: () => unknown) => {
  try {
    run();
  } catch (error) {
    return (error as { code?: string }).code;
  }
  return undefined;
};

describe("Validasi rubrik dan urutan tahap", () => {
  it("menolak total bobot selain 100%", () => {
    expect(
      errorCode(() => assertTotalWeight([{ weight: 60 }, { weight: 30 }], "T"))
    ).toBe("INVALID_TOTAL_WEIGHT");
    expect(
      errorCode(() => assertTotalWeight([{ weight: 60 }, { weight: 40 }], "T"))
    ).toBeUndefined();
  });

  it.each([[[1, 1]], [[1, 3]], [[2, 3]]])(
    "menolak urutan %j yang duplikat atau tidak berurutan",
    (orders) => {
      expect(errorCode(() => assertStageOrder(orders))).toBe(
        "INVALID_STAGE_ORDER"
      );
    }
  );

  it("menerima urutan valid meskipun dikirim acak", () => {
    expect(errorCode(() => assertStageOrder([2, 1, 3]))).toBeUndefined();
  });

  it("membatasi threshold 0-100 dan minimum score 1-5", () => {
    const body = (threshold: number, minimumScore: number) => ({
      title: "Judul",
      position: "Backend Engineer",
      description: "Deskripsi",
      stages: [
        {
          ...newStage(1),
          passingThreshold: threshold,
          criteria: [
            { name: "A", weight: 50, minimumScore },
            { name: "B", weight: 50, minimumScore: 3 },
          ],
        },
      ],
    });
    const isValid = (threshold: number, minimumScore: number) =>
      createChallengeSchema.safeParse(body(threshold, minimumScore)).success;

    expect(isValid(0, 1)).toBe(true);
    expect(isValid(100, 5)).toBe(true);
    expect(isValid(72.55, 3)).toBe(true);
    expect(isValid(-1, 3)).toBe(false);
    expect(isValid(101, 3)).toBe(false);
    expect(isValid(70.123, 3)).toBe(false);
    expect(isValid(70, 0)).toBe(false);
    expect(isValid(70, 6)).toBe(false);
  });

  it("menolak body PATCH kosong dan field yang tidak dikenal", () => {
    expect(updateChallengeSchema.safeParse({}).success).toBe(false);
    expect(
      updateChallengeSchema.safeParse({ recruiterId: "lain" }).success
    ).toBe(false);
  });
});

describe("Penguncian rubrik (TC-05)", () => {
  const locked = buildStage(1, { rubricLocked: true });

  it.each([
    ["threshold", { passingThreshold: 85 }],
    [
      "bobot",
      {
        criteria: [
          { ...locked.criteria[0], weight: 50 },
          { ...locked.criteria[1], weight: 50 },
        ],
      },
    ],
    [
      "minimum score",
      {
        criteria: [
          { ...locked.criteria[0], minimumScore: 1 },
          locked.criteria[1],
        ],
      },
    ],
    [
      "penggantian kriteria",
      {
        criteria: [
          locked.criteria[0],
          { name: "Documentation", weight: 40, minimumScore: 3 },
        ],
      },
    ],
  ])("menolak perubahan %s pada tahap terkunci", (_label, change) => {
    expect(
      errorCode(() =>
        planStageChanges(
          [locked],
          { stages: [{ id: locked.id, ...change }] },
          true
        )
      )
    ).toBe("RUBRIC_LOCKED");
  });

  it("menerima tahap terkunci yang dikirim utuh tanpa perubahan rubrik", () => {
    const plan = planStageChanges(
      [locked],
      {
        stages: [
          {
            id: locked.id,
            name: "Nama baru",
            order: 1,
            passingThreshold: 70,
            criteria: [...locked.criteria].reverse(),
          },
        ],
      },
      true
    );
    expect(plan.updates[0].data.name).toBe("Nama baru");
    expect(plan.updates[0].data.passingThreshold).toBeUndefined();
    expect(plan.updates[0].criteria).toBeUndefined();
  });

  it("hanya mengunci tahap yang sudah dinilai", () => {
    const plan = planStageChanges(
      [locked, buildStage(2)],
      { stages: [{ id: "stage-2", passingThreshold: 85 }] },
      true
    );
    expect(plan.updates).toHaveLength(1);
    expect(plan.updates[0].data.passingThreshold).toBe(85);
  });
});

describe("Penguncian urutan dan perubahan tahap", () => {
  const stages = [buildStage(1), buildStage(2)];

  it.each([
    ["menambah", { stages: [newStage(3)] }],
    ["menghapus", { removeStageIds: ["stage-2"] }],
    [
      "mengurutkan ulang",
      {
        stages: [
          { id: "stage-1", order: 2 },
          { id: "stage-2", order: 1 },
        ],
      },
    ],
  ])("menolak %s tahap setelah ada pelamar", (_label, input) => {
    expect(errorCode(() => planStageChanges(stages, input, true))).toBe(
      "STAGE_ORDER_LOCKED"
    );
    expect(
      errorCode(() => planStageChanges(stages, input, false))
    ).toBeUndefined();
  });

  it("menukar urutan tahap bila belum ada pelamar", () => {
    const plan = planStageChanges(
      stages,
      {
        stages: [
          { id: "stage-1", order: 2 },
          { id: "stage-2", order: 1 },
        ],
      },
      false
    );
    expect(plan.reorder).toEqual([
      { id: "stage-1", stageNumber: 2 },
      { id: "stage-2", stageNumber: 1 },
    ]);
  });

  it("menolak penghapusan yang membuat urutan berlubang atau tanpa tahap", () => {
    expect(
      errorCode(() =>
        planStageChanges(stages, { removeStageIds: ["stage-1"] }, false)
      )
    ).toBe("INVALID_STAGE_ORDER");
    expect(
      errorCode(() =>
        planStageChanges(
          stages,
          { removeStageIds: ["stage-1", "stage-2"] },
          false
        )
      )
    ).toBe("VALIDATION_ERROR");
  });

  it("menolak tahap atau kriteria dari tantangan lain", () => {
    expect(
      errorCode(() =>
        planStageChanges(stages, { stages: [{ id: "asing", name: "X" }] }, false)
      )
    ).toBe("STAGE_NOT_FOUND");
    expect(
      errorCode(() =>
        planStageChanges(
          stages,
          {
            stages: [
              {
                id: "stage-1",
                criteria: [
                  { id: "c2-1", name: "A", weight: 50, minimumScore: 3 },
                  { name: "B", weight: 50, minimumScore: 3 },
                ],
              },
            ],
          },
          false
        )
      )
    ).toBe("INVALID_CRITERIA");
  });

  it("memilah kriteria yang diubah, dibuat, dan dihapus", () => {
    const plan = planStageChanges(
      stages,
      {
        stages: [
          {
            id: "stage-1",
            criteria: [
              { id: "c1-1", name: "API Design", weight: 70, minimumScore: 3 },
              { name: "Testing", weight: 30, minimumScore: 2 },
            ],
          },
        ],
      },
      false
    );
    expect(plan.updates[0].criteria).toEqual({
      removeIds: ["c1-2"],
      update: [{ id: "c1-1", name: "API Design", weight: 70, minimumScore: 3 }],
      create: [{ name: "Testing", weight: 30, minimumScore: 2 }],
    });
  });
});
