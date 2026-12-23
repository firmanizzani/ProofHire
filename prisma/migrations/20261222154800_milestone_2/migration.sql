-- CreateEnum
CREATE TYPE "ApplicationStatus" AS ENUM ('BERJALAN', 'GUGUR', 'DITERIMA');

-- CreateEnum
CREATE TYPE "ApplicationStageStatus" AS ENUM ('BELUM_KIRIM', 'MENUNGGU_PENILAIAN', 'DINILAI');

-- CreateEnum
CREATE TYPE "StageDecision" AS ENUM ('LULUS', 'GUGUR');

-- CreateEnum
CREATE TYPE "AuditActorType" AS ENUM ('SYSTEM', 'RECRUITER');

-- CreateEnum
CREATE TYPE "AuditAction" AS ENUM ('APPLICATION_CREATED', 'STAGE_ADVANCED', 'APPLICATION_FAILED', 'APPLICATION_ACCEPTED', 'APPLICATION_REACTIVATED');

-- AlterTable: users & challenges
ALTER TABLE "users" ADD COLUMN "updated_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP;
ALTER TABLE "challenges" ADD COLUMN "updated_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP;

-- AlterTable: stages & criteria
ALTER TABLE "stages"
ADD COLUMN "name" VARCHAR(150) NOT NULL DEFAULT 'Tahap 1',
ADD COLUMN "passing_threshold" DECIMAL(5,2) NOT NULL DEFAULT 70.0,
ADD COLUMN "rubric_locked_at" TIMESTAMPTZ;

ALTER TABLE "criteria" ADD COLUMN "minimum_score" INTEGER NOT NULL DEFAULT 1;

-- AlterTable: applications
ALTER TABLE "applications"
ADD COLUMN "active_stage_id" UUID,
ADD COLUMN "overall_status" "ApplicationStatus" NOT NULL DEFAULT 'BERJALAN',
ADD COLUMN "updated_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP;

-- CreateTable: application_stages
CREATE TABLE "application_stages" (
    "id" UUID NOT NULL,
    "application_id" UUID NOT NULL,
    "stage_id" UUID NOT NULL,
    "status" "ApplicationStageStatus" NOT NULL DEFAULT 'BELUM_KIRIM',
    "outcome" "StageDecision",
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "application_stages_pkey" PRIMARY KEY ("id")
);

-- CreateTable: audit_logs
CREATE TABLE "audit_logs" (
    "id" UUID NOT NULL,
    "application_id" UUID NOT NULL,
    "actor_id" UUID,
    "actor_type" "AuditActorType" NOT NULL,
    "action" "AuditAction" NOT NULL,
    "before_status" "ApplicationStatus",
    "after_status" "ApplicationStatus" NOT NULL,
    "from_stage_id" UUID,
    "to_stage_id" UUID,
    "reason" TEXT NOT NULL,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "audit_logs_pkey" PRIMARY KEY ("id")
);

-- CreateTable: ai_summaries
CREATE TABLE "ai_summaries" (
    "id" UUID NOT NULL,
    "submission_id" UUID NOT NULL,
    "tech_stack" JSONB NOT NULL,
    "claimed_features" JSONB NOT NULL,
    "verification_items" JSONB NOT NULL,
    "generated_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ai_summaries_pkey" PRIMARY KEY ("id")
);

-- Backfill application_stages for existing applications and stages
INSERT INTO "application_stages" ("id", "application_id", "stage_id", "status", "outcome", "created_at", "updated_at")
SELECT
    gen_random_uuid(),
    a."id",
    st."id",
    CASE
        WHEN asm."id" IS NOT NULL THEN 'DINILAI'::"ApplicationStageStatus"
        WHEN sub."id" IS NOT NULL THEN 'MENUNGGU_PENILAIAN'::"ApplicationStageStatus"
        ELSE 'BELUM_KIRIM'::"ApplicationStageStatus"
    END,
    CASE
        WHEN asm."id" IS NULL THEN NULL
        WHEN asm."final_score" >= st."passing_threshold" THEN 'LULUS'::"StageDecision"
        ELSE 'GUGUR'::"StageDecision"
    END,
    a."applied_at",
    CURRENT_TIMESTAMP
FROM "applications" a
JOIN "stages" st ON st."challenge_id" = a."challenge_id"
LEFT JOIN "submissions" sub ON sub."application_id" = a."id" AND sub."stage_id" = st."id"
LEFT JOIN "assessments" asm ON asm."submission_id" = sub."id";

-- Backfill assessments.decision and assessments.reason safely
ALTER TABLE "assessments"
ADD COLUMN "decision" "StageDecision",
ADD COLUMN "reason" TEXT;

UPDATE "assessments" asm
SET
    "decision" = CASE
        WHEN asm."final_score" >= st."passing_threshold" THEN 'LULUS'::"StageDecision"
        ELSE 'GUGUR'::"StageDecision"
    END,
    "reason" = CASE
        WHEN asm."final_score" >= st."passing_threshold" THEN 'Memenuhi syarat kelulusan tahap.'
        ELSE 'Belum memenuhi syarat kelulusan tahap.'
    END
FROM "submissions" sub
JOIN "stages" st ON st."id" = sub."stage_id"
WHERE asm."submission_id" = sub."id";

ALTER TABLE "assessments"
ALTER COLUMN "decision" SET NOT NULL,
ALTER COLUMN "reason" SET NOT NULL;

-- Lock rubrics for stages that already have assessments
UPDATE "stages" st
SET "rubric_locked_at" = CURRENT_TIMESTAMP
WHERE EXISTS (
    SELECT 1
    FROM "submissions" sub
    JOIN "assessments" asm ON asm."submission_id" = sub."id"
    WHERE sub."stage_id" = st."id"
);

-- Backfill applications.overall_status and applications.active_stage_id
UPDATE "applications" a
SET
    "overall_status" = CASE
        WHEN aps."outcome" = 'LULUS'::"StageDecision" THEN 'DITERIMA'::"ApplicationStatus"
        WHEN aps."outcome" = 'GUGUR'::"StageDecision" THEN 'GUGUR'::"ApplicationStatus"
        ELSE 'BERJALAN'::"ApplicationStatus"
    END,
    "active_stage_id" = CASE
        WHEN aps."outcome" = 'LULUS'::"StageDecision" THEN NULL
        ELSE aps."stage_id"
    END
FROM "application_stages" aps
JOIN "stages" st ON st."id" = aps."stage_id"
WHERE aps."application_id" = a."id" AND st."stage_number" = 1;

-- Backfill submissions.application_stage_id and attempt_no before dropping old columns
ALTER TABLE "submissions"
ADD COLUMN "application_stage_id" UUID,
ADD COLUMN "attempt_no" INTEGER NOT NULL DEFAULT 1;

UPDATE "submissions" s
SET "application_stage_id" = aps."id"
FROM "application_stages" aps
WHERE aps."application_id" = s."application_id" AND aps."stage_id" = s."stage_id";

ALTER TABLE "submissions" ALTER COLUMN "application_stage_id" SET NOT NULL;

-- Drop old constraints/columns on submissions
ALTER TABLE "submissions" DROP CONSTRAINT "submissions_application_id_fkey";
ALTER TABLE "submissions" DROP CONSTRAINT "submissions_stage_id_fkey";
DROP INDEX "submissions_application_id_stage_id_key";
ALTER TABLE "submissions" DROP COLUMN "application_id", DROP COLUMN "stage_id";

-- CreateIndex
CREATE UNIQUE INDEX "application_stages_application_id_stage_id_key" ON "application_stages"("application_id", "stage_id");
CREATE UNIQUE INDEX "ai_summaries_submission_id_key" ON "ai_summaries"("submission_id");
CREATE UNIQUE INDEX "submissions_application_stage_id_attempt_no_key" ON "submissions"("application_stage_id", "attempt_no");

-- AddForeignKey
ALTER TABLE "applications" ADD CONSTRAINT "applications_active_stage_id_fkey" FOREIGN KEY ("active_stage_id") REFERENCES "stages"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "application_stages" ADD CONSTRAINT "application_stages_application_id_fkey" FOREIGN KEY ("application_id") REFERENCES "applications"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "application_stages" ADD CONSTRAINT "application_stages_stage_id_fkey" FOREIGN KEY ("stage_id") REFERENCES "stages"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "submissions" ADD CONSTRAINT "submissions_application_stage_id_fkey" FOREIGN KEY ("application_stage_id") REFERENCES "application_stages"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "audit_logs" ADD CONSTRAINT "audit_logs_application_id_fkey" FOREIGN KEY ("application_id") REFERENCES "applications"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "audit_logs" ADD CONSTRAINT "audit_logs_actor_id_fkey" FOREIGN KEY ("actor_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "audit_logs" ADD CONSTRAINT "audit_logs_from_stage_id_fkey" FOREIGN KEY ("from_stage_id") REFERENCES "stages"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "audit_logs" ADD CONSTRAINT "audit_logs_to_stage_id_fkey" FOREIGN KEY ("to_stage_id") REFERENCES "stages"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "ai_summaries" ADD CONSTRAINT "ai_summaries_submission_id_fkey" FOREIGN KEY ("submission_id") REFERENCES "submissions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddCheckConstraint
ALTER TABLE "stages" ADD CONSTRAINT "stages_passing_threshold_check" CHECK ("passing_threshold" >= 0 AND "passing_threshold" <= 100);
ALTER TABLE "criteria" ADD CONSTRAINT "criteria_minimum_score_check" CHECK ("minimum_score" BETWEEN 1 AND 5);
ALTER TABLE "submissions" ADD CONSTRAINT "submissions_attempt_no_check" CHECK ("attempt_no" >= 1);
