# Entity Relationship Diagram (ERD) & Skema Database — ProofHire Milestone 2

Dokumen ini mendeskripsikan skema database relasional PostgreSQL (Supabase) yang dikelola melalui Prisma ORM pada [prisma/schema.prisma](../prisma/schema.prisma) setelah migration Milestone 2 ([20261222154800_milestone_2/migration.sql](../prisma/migrations/20261222154800_milestone_2/migration.sql)).

---

## Diagram Relasi (11 Entitas)

```mermaid
erDiagram
    users ||--o{ challenges : "owns (recruiter_id)"
    users ||--o{ applications : "applies (candidate_id)"
    users ||--o{ assessments : "grades (recruiter_id)"
    users ||--o{ audit_logs : "actor (optional)"

    challenges ||--o{ stages : "has"
    challenges ||--o{ applications : "receives"

    stages ||--o{ criteria : "has rubric"
    stages ||--o{ application_stages : "tracks progress"
    stages ||--o{ applications : "active_stage_id (optional)"
    stages ||--o{ audit_logs : "from_stage_id / to_stage_id"

    applications ||--o{ application_stages : "has stages"
    applications ||--o{ audit_logs : "records history"

    application_stages ||--o{ submissions : "receives attempts"

    submissions ||--o| assessments : "graded once"
    submissions ||--o| ai_summaries : "cached summary"

    assessments ||--o{ assessment_scores : "contains scores"
    criteria ||--o{ assessment_scores : "scored by"
```

---

## Enum Database

| Enum | Nilai |
| :--- | :--- |
| `Role` | `CANDIDATE`, `RECRUITER` |
| `ApplicationStatus` | `BERJALAN`, `GUGUR`, `DITERIMA` |
| `ApplicationStageStatus` | `BELUM_KIRIM`, `MENUNGGU_PENILAIAN`, `DINILAI` |
| `StageDecision` | `LULUS`, `GUGUR` |
| `AuditActorType` | `SYSTEM`, `RECRUITER` |
| `AuditAction` | `APPLICATION_CREATED`, `STAGE_ADVANCED`, `APPLICATION_FAILED`, `APPLICATION_ACCEPTED`, `APPLICATION_REACTIVATED` |

---

## Kamus Data (11 Tabel)

| Tabel (Prisma Model) | Kolom Utama | Constraint & Catatan |
| :--- | :--- | :--- |
| `users` (`User`) | `id` (UUID PK), `name`, `email`, `password_hash`, `role`, `created_at`, `updated_at` | `UNIQUE(email)` |
| `challenges` (`Challenge`) | `id` (UUID PK), `recruiter_id` (FK -> `users.id`), `title`, `position`, `description`, `created_at`, `updated_at` | `ON DELETE RESTRICT` |
| `stages` (`Stage`) | `id` (UUID PK), `challenge_id` (FK -> `challenges.id`), `stage_number`, `name`, `instructions`, `passing_threshold` (`DECIMAL(5,2)`), `rubric_locked_at` (nullable) | `UNIQUE(challenge_id, stage_number)`, `CHECK(passing_threshold >= 0 AND passing_threshold <= 100)` |
| `criteria` (`Criterion`) | `id` (UUID PK), `stage_id` (FK -> `stages.id`), `name`, `weight` (`INT`), `minimum_score` (`INT`) | `CHECK(minimum_score BETWEEN 1 AND 5)`, total `weight` = `100` per stage |
| `applications` (`Application`) | `id` (UUID PK), `candidate_id` (FK -> `users.id`), `challenge_id` (FK -> `challenges.id`), `active_stage_id` (nullable FK -> `stages.id`), `overall_status`, `applied_at`, `updated_at` | `UNIQUE(candidate_id, challenge_id)` |
| `application_stages` (`ApplicationStage`) | `id` (UUID PK), `application_id` (FK -> `applications.id`), `stage_id` (FK -> `stages.id`), `status`, `outcome` (nullable), `created_at`, `updated_at` | `UNIQUE(application_id, stage_id)` |
| `submissions` (`Submission`) | `id` (UUID PK), `application_stage_id` (FK -> `application_stages.id`), `repository_url`, `summary`, `attempt_no` (`INT`), `submitted_at` | `UNIQUE(application_stage_id, attempt_no)`, `CHECK(attempt_no >= 1)` |
| `assessments` (`Assessment`) | `id` (UUID PK), `submission_id` (FK -> `submissions.id`), `recruiter_id` (FK -> `users.id`), `final_score` (`DECIMAL(4,1)`), `decision`, `reason`, `assessed_at` | `UNIQUE(submission_id)` |
| `assessment_scores` (`AssessmentScore`) | `id` (UUID PK), `assessment_id` (FK -> `assessments.id`), `criterion_id` (FK -> `criteria.id`), `score` (`INT`) | `UNIQUE(assessment_id, criterion_id)` |
| `audit_logs` (`AuditLog`) | `id` (UUID PK), `application_id` (FK -> `applications.id`), `actor_id` (nullable FK -> `users.id`), `actor_type`, `action`, `before_status` (nullable), `after_status`, `from_stage_id` (nullable FK), `to_stage_id` (nullable FK), `reason`, `created_at` | Append-only riwayat perubahan status & tahap |
| `ai_summaries` (`AISummary`) | `id` (UUID PK), `submission_id` (FK -> `submissions.id`), `tech_stack` (`JSONB`), `claimed_features` (`JSONB`), `verification_items` (`JSONB`), `generated_at`, `updated_at` | `UNIQUE(submission_id)` |

---

## Strategi Migration Non-Destruktif (`20261222154800_milestone_2`)

Migration Milestone 2 dirancang tanpa menghapus data Milestone 1 di Supabase:
1. Menambahkan enum dan kolom baru (`stages.name`, `stages.passing_threshold`, `stages.rubric_locked_at`, `criteria.minimum_score`, `applications.active_stage_id`, `applications.overall_status`).
2. Membuat tabel `application_stages`, `audit_logs`, dan `ai_summaries`.
3. Melakukan *backfill* `application_stages` serta `assessments.decision`/`reason` dari data tahap tunggal Milestone 1.
4. Mengunci `stages.rubric_locked_at` untuk stage yang sudah memiliki assessment.
5. Memindahkan relasi `submissions` dari `(application_id, stage_id)` ke `application_stage_id` + `attempt_no` setelah seluruh data terisi konsisten.
