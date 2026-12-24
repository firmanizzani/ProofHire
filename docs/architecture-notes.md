# Architecture Notes — ProofHire Milestone 2

ProofHire dibangun menggunakan pola **Modular Monolith** dengan **Layered Architecture** di atas satu repository Next.js App Router (TypeScript) dan Supabase PostgreSQL.

---

## Arsitektur Lapisan

```mermaid
flowchart TD
    UI["Pages & Client Components (src/app, src/components)"] --> API["Next.js Route Handlers (src/app/api)"]
    API --> AUTH["Session & Role Guard (src/services/auth/session.ts)"]
    API --> VAL["Zod Schemas (src/validations)"]
    API --> SVC["Domain Services (src/services)"]
    SVC --> REPO["Repositories (src/repositories)"]
    REPO --> PRISMA["Prisma Client -> Supabase PostgreSQL (:6543)"]
    SVC --> EXT["External Integrations (src/lib/github.ts, src/lib/gemini.ts)"]
```

### Tanggung Jawab Tiap Folder
- `src/app/` & `src/components/`: UI halaman auth, kandidat, dan recruiter (tidak pernah mengakses database secara langsung).
- `src/app/api/`: HTTP entrypoint tipis — autentikasi cookie JWT (`requireAuthUser`), parsing Zod (`params`, `body`, query), memanggil service, lalu memetakan error ke status HTTP via `handleRouteError`.
- `src/validations/`: Skema Zod terpusat untuk UUID, auth, tantangan multi-tahap, pengiriman karya, penilaian, reaktivasi, dan AI summary.
- `src/services/`: Business logic murni & orkestrasi aturan seleksi (`scoring.ts`, `decision.service.ts`, `challenge-rules.ts`, `assessment.service.ts`, `application.service.ts`, `submission.service.ts`, `audit.service.ts`, `ai-summary.service.ts`).
- `src/repositories/`: Query database & pengelolaan transaction Prisma (`$transaction`, `SELECT ... FOR UPDATE`).
- `src/lib/`: Klien eksternal (`prisma.ts`, `auth.ts`, `github.ts`, `gemini.ts`, `response.ts`, `api-client.ts`, `challenge-api.ts`, `candidate-api.ts`, `m2-api.ts`).

---

## Keputusan Teknis Utama

### 1. Integritas Data, Transaction & Pencegahan Race Condition
- **Transaction atomik (`assessSubmission`):** Penilaian, pencatatan skor kriteria, penguncian `stages.rubricLockedAt`, upsert `application_stages` tahap berikutnya, update `applications.overallStatus`/`activeStageId`, dan pembuatan `AuditLog` dijalankan dalam satu `prisma.$transaction`.
- **Urutan penguncian baris (`SELECT ... FOR UPDATE`):**
  - `challengeRepository.updateWithLock` (`PATCH /api/challenges/[id]`) mengunci `challenges` lalu `stages` terurut `ORDER BY "id" FOR UPDATE`.
  - `executeAssessmentWithLock` (`POST /api/submissions/[id]/assess`) mengunci `stages` (`ORDER BY "id" FOR UPDATE`) lalu `applications` (`FOR UPDATE`) sebelum membaca ulang kriteria/threshold dan menghitung skor. Urutan `stages(id) -> applications` konsisten dengan `PATCH` sehingga mencegah deadlock sekaligus menutup celah skor dihitung dari rubrik lama saat rubrik baru saja diedit.
  - Timeout transaksi ditetapkan `15.000 ms` (`maxWait: 10.000 ms`) menyesuaikan latensi ke Supabase region `ap-northeast-2`.
- **Perlindungan konflik:**
  - `applyToChallenge` menangani `P2002` (`409 ALREADY_APPLIED`) dan `P2003` (`409 STAGE_NOT_FOUND`).
  - `createStageSubmission` memakai klaim atomik `updateMany` pada kondisi `status = "BELUM_KIRIM"`.
  - `assessSubmission` memakai klaim atomik `status = "MENUNGGU_PENILAIAN"` plus constraint `UNIQUE(submission_id)` (`409 ALREADY_ASSESSED`).

### 2. Keamanan Role & Otorisasi Data
- Kandidat (`GET /api/challenges/[id]`, `GET /api/applications/[id]`, `GET /api/applications/[id]/progress`) **tidak pernah menerima** `passingThreshold`, `criteria`, `weight`, `minimumScore`, maupun skor mentah — hanya status tahap, status kunci (`isLocked`), dan label feedback kualitatif (`Sangat Baik`, `Baik`, `Cukup`, `Kurang`).
- Seluruh aksi penulisan atau baca data internal recruiter (`PATCH` challenge, `/challenges/[id]/submissions`, `/submissions/[id]`, `/assess`, `/ai-summary`, `/audit-logs`, `/reactivate`) memverifikasi kepemilikan `challenge.recruiterId === user.id`.

### 3. Keandalan Integrasi AI Summary
- **Pengambilan README (`src/lib/github.ts`):** memvalidasi host `github.com/<owner>/<repo>` secara ketat lalu membentuk URL `raw.githubusercontent.com/<owner>/<repo>/HEAD/{README.md,readme.md,Readme.md}` dengan batas timeout `5 detik` dan ukuran maksimal `64 KB` tanpa API token GitHub.
- **Google Gemini (`src/lib/gemini.ts`):** memanggil model `gemini-3.5-flash-lite` dengan timeout `8 detik`, maksimal `1x` retry untuk error jaringan/`408`/`429`/`5xx`, pembatas prompt agar isi README diperlakukan sebagai data tidak tepercaya, dan validasi output JSON via Zod (`aiSummaryContentSchema`).
- **Fallback non-blocking:** Kegagalan README/Gemini menghasilkan HTTP `503` berisi `{ status: "UNAVAILABLE", reason, originalSummary, canRetry }` tanpa memblokir proses penilaian rubrik dan tanpa menghapus cache AI Summary lama jika `regenerate` gagal.

### 4. Koneksi Database Deployment
- Runtime Next.js (`DATABASE_URL`) terhubung ke Supabase **Transaction Pooler port `6543`** (`?pgbouncer=true`).
- Migrasi Prisma (`DIRECT_URL`) terhubung ke **port `5432`** agar DDL dan advisory lock Prisma Migrate berjalan stabil.
