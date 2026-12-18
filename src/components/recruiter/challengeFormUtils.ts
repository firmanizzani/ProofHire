export interface CriterionDraft {
  key: string;
  name: string;
  weight: string;
}

export interface ChallengeFormValues {
  title: string;
  position: string;
  description: string;
  instructions: string;
  criteria: CriterionDraft[];
}

export interface ChallengeFormErrors {
  title?: string;
  position?: string;
  description?: string;
  instructions?: string;
  criteria?: string;
  rows: Record<string, { name?: string; weight?: string }>;
}

export const MIN_CRITERIA = 2;
export const REQUIRED_TOTAL_WEIGHT = 100;

export const LIMITS = {
  title: 150,
  description: 5000,
  instructions: 10000,
  criterionName: 150,
};

export const POSITION_OPTIONS = [
  "Frontend Engineer",
  "Backend Engineer",
  "Fullstack Engineer",
  "Mobile Engineer",
  "UI/UX Designer",
  "Data Analyst",
].map((value) => ({ value, label: value }));

let keySequence = 0;

export function newRow(): CriterionDraft {
  keySequence += 1;
  return { key: `criterion-row-${keySequence}`, name: "", weight: "" };
}

export function parseWeight(value: string): number | null {
  const trimmed = value.trim();
  if (!/^\d+$/.test(trimmed)) return null;
  return Number(trimmed);
}

export function sumWeights(rows: CriterionDraft[]): number {
  return rows.reduce((sum, row) => sum + (parseWeight(row.weight) ?? 0), 0);
}

export function hasAnyWeight(rows: CriterionDraft[]): boolean {
  return rows.some((row) => row.weight.trim() !== "");
}

export function weightMessage(total: number): string {
  const gap = Math.abs(REQUIRED_TOTAL_WEIGHT - total);
  const direction = total < REQUIRED_TOTAL_WEIGHT ? "kurang" : "lebih";
  return `Tantangan belum bisa disimpan. Total bobot harus ${REQUIRED_TOTAL_WEIGHT}%, saat ini ${total}% (${direction} ${gap}%). Perbaiki nilai bobot lalu simpan lagi.`;
}

export function validateChallengeForm(
  values: ChallengeFormValues
): ChallengeFormErrors {
  const errors: ChallengeFormErrors = { rows: {} };

  const title = values.title.trim();
  if (title.length < 3 || title.length > LIMITS.title) {
    errors.title = `Judul wajib diisi (3–${LIMITS.title} karakter).`;
  }

  if (!values.position) {
    errors.position = "Pilih posisi yang dituju.";
  }

  const description = values.description.trim();
  if (description.length < 10 || description.length > LIMITS.description) {
    errors.description = `Deskripsi wajib diisi (10–${LIMITS.description} karakter).`;
  }

  const instructions = values.instructions.trim();
  if (instructions.length < 10 || instructions.length > LIMITS.instructions) {
    errors.instructions = `Instruksi tugas wajib diisi (10–${LIMITS.instructions} karakter).`;
  }

  if (values.criteria.length < MIN_CRITERIA) {
    errors.criteria = `Minimal ${MIN_CRITERIA} kriteria.`;
  }

  values.criteria.forEach((row) => {
    const rowErrors: { name?: string; weight?: string } = {};
    const name = row.name.trim();
    if (name.length < 1 || name.length > LIMITS.criterionName) {
      rowErrors.name = `Nama kriteria wajib diisi (1–${LIMITS.criterionName} karakter).`;
    }
    const weight = parseWeight(row.weight);
    if (weight === null || weight < 1 || weight > 100) {
      rowErrors.weight = "Bobot harus bilangan bulat 1–100.";
    }
    if (rowErrors.name || rowErrors.weight) {
      errors.rows[row.key] = rowErrors;
    }
  });

  return errors;
}

export function hasFormErrors(errors: ChallengeFormErrors): boolean {
  return (
    Boolean(
      errors.title ||
        errors.position ||
        errors.description ||
        errors.instructions ||
        errors.criteria
    ) || Object.keys(errors.rows).length > 0
  );
}
