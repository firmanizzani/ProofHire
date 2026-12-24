# Laporan Pengujian — ProofHire Milestone 2

Dokumen ini merangkum skenario pengujian unit, integrasi API, dan status verifikasi teknis untuk Milestone 2.

---

## 1. Unit & Integration Testing (Vitest)

Perintah eksekusi:
```bash
npm run test:run
```

| File Pengujian | Cakupan Skenario | Jumlah Test | Status |
| :--- | :--- | :---: | :--- |
| [scoring.test.ts](../tests/unit/scoring.test.ts) | `UT-01`, `UT-02`, `UT-07` — perhitungan bobot, skor sempurna `100`, pembulatan 1 desimal, penolakan kriteria tidak lengkap/duplikat | 3 | Lulus (`3/3`) |
| [decision.test.ts](../tests/unit/decision.test.ts) | `UT-03`–`UT-06` — tepat threshold + minimum lulus (`LULUS`), di bawah threshold (`GUGUR`), total cukup tapi minimum gagal (`GUGUR`) | 5 | Lulus (`5/5`) |
| [challenge-rules.test.ts](../tests/unit/challenge-rules.test.ts) | Validasi rubrik `100%`, `RUBRIC_LOCKED`, `STAGE_ORDER_LOCKED`, edit nama/instruksi tahap terkunci, hapus & urut ulang tahap | 20 | Lulus (`20/20`) |
| [ai-summary.test.ts](../tests/integration/ai-summary.test.ts) | Parsing URL GitHub, cache hit, `regenerate`, prompt injection safety, fallback `README_NOT_FOUND` / `AI_FAILED`, retention saat regenerate gagal | 25 | Lulus (`25/25`) |
| **Total** | | **53** | **53/53 Lulus** |

---

## 2. Verifikasi Build, Typecheck & Lint

Dijalankan pada commit terbaru branch `main` (`d8469a5`):

| Pemeriksaan | Perintah | Hasil |
| :--- | :--- | :--- |
| Route Typegen | `npx next typegen` | Lulus |
| TypeScript | `npx tsc --noEmit` | Lulus |
| ESLint | `npm run lint` | Lulus |
| Production Build | `npm run build` | Lulus (`next build` Next.js 16.5.3 Turbopack) |

---

## 3. Matriks Skenario API & End-to-End Backend

Pengujian HTTP terhadap `next start` + Supabase PostgreSQL mencakup skenario inti Milestone 2 (data uji sementara dibersihkan kembali setelah pengujian):

| ID | Skenario | Expected Result | Status Observasi |
| :--- | :--- | :--- | :--- |
| `TC-01` | Penilaian tepat/di atas threshold & minimum score terpenuhi | `201`, `LULUS`, `overallStatus: "BERJALAN"`, maju ke `nextStageId` | Lulus |
| `TC-02` | Total skor cukup, satu kriteria di bawah `minimumScore` | `201`, `GUGUR`, audit `APPLICATION_FAILED` | Lulus |
| `TC-03` | Lulus tahap terakhir | `201`, `LULUS`, `overallStatus: "DITERIMA"`, audit `APPLICATION_ACCEPTED` | Lulus |
| `TC-04` | Kirim karya ke tahap yang bukan `activeStageId` | Ditolak `409 STAGE_NOT_ACTIVE`, status database konsisten | Lulus |
| `TC-05` | Ubah rubrik pada stage yang sudah `rubricLockedAt != null` | Ditolak `409 RUBRIC_LOCKED`, rubrik tetap | Lulus |
| `TC-06` | Generate AI Summary dengan README GitHub publik valid (`honojs/hono`) | `200 AVAILABLE`, tersimpan di `ai_summaries` | Lulus (diverifikasi di BE-1 & seed E2E) |
| `TC-07` | AI Summary saat README `404` / Gemini gagal | `503 AI_UNAVAILABLE`, `data.status: "UNAVAILABLE"`, `originalSummary` kembali, assessment tetap bisa | Lulus |
| `TC-08` | Reaktivasi lamaran `GUGUR` dengan `reason` valid | `200 BERJALAN`, tahap dibuka (`BELUM_KIRIM`), submit ulang menjadi `attemptNo: 2`, audit `APPLICATION_REACTIVATED` | Lulus |
| `TC-09` | Reaktivasi tanpa `reason` | Ditolak `400 VALIDATION_ERROR` | Lulus |
| `TC-10` | Penilaian ganda / paralel pada submission yang sama | Hanya 1 sukses `201`, duplikat ditolak `409` | Lulus |
| `TC-11` | Akses lintas kepemilikan (recruiter B / kandidat ke endpoint recruiter) | Ditolak `403` / `404` | Lulus |
| `TC-12` | Kandidat membaca `/progress` & `/challenges/[id]` | Tidak ada skor mentah, bobot, `passingThreshold`, atau `minimumScore` | Lulus |
| `TC-13` | Buka ulang AI Summary tanpa `regenerate` | Membaca cache (`GET` / `POST { regenerate: false }`) | Lulus |
| `TC-14` | `POST /ai-summary` dengan `{ regenerate: true }` | Memproses ringkasan baru; kegagalan menjaga ringkasan lama | Lulus |
| `TC-15` | Race `PATCH /api/challenges/[id]` vs `POST /api/submissions/[id]/assess` | Diserialisasi via `SELECT ... FOR UPDATE`; skor & `passingThreshold` konsisten (`patch: 200` + `assess: 201 GUGUR` terhadap threshold baru `95`) | Lulus |
| `EX-01` | `GET /api/challenges/[id]/submissions` (all + `?stageId=`) & `GET /api/submissions/[id]` | `200` pemilik, `400` UUID invalid, `403` lintas role/owner, `404` tidak ada | Lulus |

---

## 4. Pengujian UI Browser & Deployment

- **Status saat ini:**
  - Smoke check halaman `/login` (`200`), `/recruiter/assessments` (`200`), dan seluruh endpoint `GET` FE-2 pada `main` terverifikasi `200`.
  - Seluruh temuan QA manual UI FE-2 (race pada pemilihan kandidat cepat di `assessments/page.tsx`, status per submission pasca reaktivasi dengan `Boolean(sub.assessment)`, lookup `minimumScore` dari `stage.criteria[]` pada `/recruiter/applications/[id]`, `z-index` + `pb-36` di `AuthShell`/`CandidateChallengesView`, serta reset input `ReactivateDialog`) telah diperbaiki dan digabungkan pada PR #16 (`d8469a5`).
