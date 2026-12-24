# ProofHire — Seleksi Berbasis Karya

Aplikasi web seleksi kandidat berbasis tantangan karya multi-tahap (*work-sample assessment*) untuk **Path Project Software Engineer — Academya Arkavidia 11.0 (Kelompok 3)**.

Dibangun dengan **Next.js 16 App Router (TypeScript)**, **Tailwind CSS**, **Prisma ORM**, **Supabase PostgreSQL**, **Google Gemini (`@google/genai`)**, dan **Vitest**.

---

## Fitur Utama (Milestone 1 & Milestone 2)

- **Autentikasi & Otorisasi Berbasis Role:** Registrasi dan login (`CANDIDATE` / `RECRUITER`) dengan cookie JWT `HttpOnly` (`proofhire_token`) dan isolasi akses lintas pemilik.
- **Tantangan Multi-Tahap & Penguncian Rubrik:** Pembuatan dan penyuntingan tantangan dengan beberapa tahap berurutan, *passing threshold*, kriteria berbobot (total `100%`), *minimum score* (`1–5`), serta penguncian rubrik (`RUBRIC_LOCKED`) dan urutan tahap (`STAGE_ORDER_LOCKED`).
- **Lamaran, Pengiriman Karya & Progress Tracker:** Pengiriman karya eksklusif pada tahap aktif, status seleksi (`BERJALAN`, `GUGUR`, `DITERIMA`), tahap terkunci, serta feedback kualitatif tanpa membocorkan skor mentah ke kandidat.
- **Penilaian Berbobot, Audit Log & Reaktivasi:** Perhitungan skor & keputusan otomatis di backend dengan kunci transaksi `SELECT ... FOR UPDATE`, pencatatan audit log append-only, dan reaktivasi kandidat `GUGUR` dengan alasan wajib.
- **AI Summary Repository:** Pengambilan `README.md` publik GitHub dari `raw.githubusercontent.com`, ringkasan terstruktur oleh Google Gemini (`gemini-3.5-flash-lite`), caching di PostgreSQL, regenerasi atas permintaan, serta fallback non-blocking (`503 UNAVAILABLE`) jika README/AI gagal.

---

## Prasyarat

Pastikan lingkungan lokal sudah memiliki:
- **Node.js** `>= 20` (direkomendasikan Node.js `22+` / `24+`, karena `prisma/seed.ts` dijalankan langsung dengan `node --env-file=.env prisma/seed.ts`) dan **npm**.
- **PostgreSQL (Supabase)** dengan akses ke *Transaction Pooler* (`port 6543`) dan *Direct / Session Connection* (`port 5432`).
- **Google Gemini API Key** (`GEMINI_API_KEY`) untuk fitur AI Summary.

---

## Menyiapkan Environment, Migration & Seed

1. **Install dependencies** (otomatis menjalankan `prisma generate` via `postinstall`):
   ```bash
   npm install
   ```

2. **Siapkan file `.env` lokal** dari template [`.env.example`](.env.example):
   ```bash
   cp .env.example .env
   ```
   Isi variabel berikut di `.env`:
   - `DATABASE_URL` — Connection string PostgreSQL Supabase (**Transaction Pooler**, port `6543`, `?pgbouncer=true`)
   - `DIRECT_URL` — Connection string PostgreSQL Supabase (**Session Pooler / Direct**, port `5432`) untuk Prisma Migrate
   - `JWT_SECRET` — String acak rahasia untuk penandatanganan JWT (24 jam)
   - `JWT_EXPIRES_IN` — `"24h"`
   - `GEMINI_API_KEY` — API Key Google Gemini untuk fitur AI Summary
   - `NEXT_PUBLIC_APP_URL` — `"http://localhost:3000"`

3. **Jalankan migration & seed database:**
   ```bash
   npx prisma migrate deploy
   npx prisma db seed
   ```
   Untuk memeriksa status sinkronisasi schema & migration:
   ```bash
   npx prisma migrate status
   ```

---

## Menjalankan & Menguji Proyek

Jalankan server development:
```bash
npm run dev
```
Buka [http://localhost:3000](http://localhost:3000) di browser.

Perintah pengujian dan verifikasi:
```bash
npm run test:run    # Vitest unit & integration tests (53 tests)
npx tsc --noEmit    # TypeScript check
npm run lint        # ESLint
npm run build       # Next.js production build
```

---

## Akun Demo & Skenario Pengujian (Milestone 2)

Setelah menjalankan `npx prisma db seed`, seluruh akun demo menggunakan password **`proofhire`**:

| Role | Email | Nama | Skenario Demo Utama |
| :--- | :--- | :--- | :--- |
| `RECRUITER` | `dimas@gmail.com` | Dimas Putra | Pemilik *Backend Selection Engine Multi-Stage* (2 tahap): ada `nadia@gmail.com` di Tahap 2 (`honojs/hono`, siap demo **AI Summary live** & nilai), `caca@gmail.com` (`GUGUR`, siap demo **reaktivasi**), dan `raka@gmail.com` (`DITERIMA`). |
| `RECRUITER` | `uta@gmail.com` | uta | Pemilik *API Gateway & Rate Limiter Multi-Stage* (2 tahap): ada `cacabilla@gmail.com` pasca reaktivasi (`attemptNo: 2`, `prisma/prisma-examples`, siap demo **AI Summary live** & riwayat audit log). |
| `RECRUITER` | `dian@gmail.com` | Dian Kusuma | Pemilik *Sistem Inventaris Gudang Multi-Stage* (3 tahap penuh) dan 1 tantangan Milestone 1 (untuk verifikasi backward compatibility). |
| `CANDIDATE` | `sinta@gmail.com` | Sinta Maharani | Masih `BELUM_KIRIM` di Tahap 1 tantangan Uta (demo **submit karya Tahap 1**) dan sedang `MENUNGGU_PENILAIAN` di Tahap 2 tantangan Dian. |
| `CANDIDATE` | `raka@gmail.com` | Raka Mahendra | `BERJALAN` di Tahap 2 (`BELUM_KIRIM`) pada tantangan 3 tahap milik Dian (demo **submit karya tahap lanjutan**). |
| `CANDIDATE` | `nadia@gmail.com` | Nadia Putri | `BERJALAN` di Tahap 2 tantangan Dimas (`honojs/hono`) dan `GUGUR` di Tahap 2 tantangan Dian. |
| `CANDIDATE` | `caca@gmail.com` | Caca Pratama | `GUGUR` di Tahap 1 tantangan Dimas dan `MENUNGGU_PENILAIAN` di Tahap 3 tantangan Dian. |
| `CANDIDATE` | `cacabilla@gmail.com` | caca | Riwayat reaktivasi `attemptNo: 2` di tantangan Uta dan `DITERIMA` di seluruh 3 tahap tantangan Dian. |

### Cara Mencoba Skenario Utama End-to-End

1. **Buat / Edit Tantangan Multi-Tahap & Locking (`RECRUITER`):**
   - Login sebagai `dimas@gmail.com` (password `proofhire`) -> buka `/recruiter/challenges/create`.
   - Buat tantangan dengan `2–3` tahap, tentukan `passingThreshold` (`0–100`), minimal 2 kriteria per tahap (total bobot `100%`), dan `minimumScore` (`1–5`).
   - Buka halaman edit pada tantangan yang sudah memiliki pelamar atau penilaian untuk melihat penguncian urutan tahap (`Urutan tahap terkunci`) dan penguncian rubrik.

2. **Progress Tracker, Tahap Terkunci & Submit Karya (`CANDIDATE`):**
   - Login sebagai `raka@gmail.com` (password `proofhire`) -> buka `/candidate/challenges` -> pilih **Sistem Inventaris Gudang Multi-Stage**.
   - Amati Tahap 1 berstatus `Lulus` beserta feedback kualitatif (`Sangat Baik`/`Baik`), Tahap 2 aktif (`BELUM_KIRIM`), dan Tahap 3 berstatus `Terkunci`.
   - Kirim tautan repositori (`https://github.com/honojs/hono`) dan ringkasan pada Tahap 2.

3. **AI Summary Live, Fallback `503` & Penilaian Berbobot (`RECRUITER`):**
   - Login sebagai `dimas@gmail.com` -> buka `/recruiter/assessments` -> pilih **Backend Selection Engine Multi-Stage** -> pilih **Tahap 2**.
   - Klik kiriman `nadia@gmail.com` (`https://github.com/honojs/hono`) -> klik **Buat ringkasan AI** (`200 AVAILABLE`), lalu coba **Buat ulang**.
   - Cek kiriman dengan URL repositori fiktif -> AI Summary menampilkan fallback `UNAVAILABLE` beserta ringkasan asli kandidat tanpa menghalangi pengisian skor `1–5`.
   - Simpan penilaian -> sistem menghitung skor akhir berbobot (`Σ (nilai / 5 × bobot)`), menentukan `LULUS`/`GUGUR`, mengunci rubrik tahap, dan memajukan status lamaran secara atomik.

4. **Result Summary, Audit Log & Reaktivasi (`RECRUITER`):**
   - Pada kiriman `caca@gmail.com` (`GUGUR` di Tahap 1 tantangan Dimas) atau `cacabilla@gmail.com` (tantangan Uta), klik **Lihat hasil & audit log** (`/recruiter/applications/[id]`).
   - Tinjau riwayat skor kriteria per tahap (`attemptNo`) dan timeline **Audit Log**.
   - Pada lamaran berstatus `GUGUR`, klik **Aktifkan kembali lamaran**, isi alasan wajib, lalu simpan -> status kembali `BERJALAN` agar kandidat dapat mengirim ulang karya pada tahap tersebut.

---

## Dokumentasi Teknis & Collection API

- [API Contract (REST Endpoints & Schema)](docs/api-contract.md)
- [Entity Relationship Diagram (ERD) & Migration](docs/erd.md)
- [Architecture Notes](docs/architecture-notes.md)
- [Laporan Pengujian (Vitest & API Matrix)](docs/testing-report.md)
- [Postman Collection (v2.1 JSON)](docs/postman/ProofHire.postman_collection.json)

### Cara Menguji API via Postman
1. Buka Postman -> klik **Import** -> pilih [docs/postman/ProofHire.postman_collection.json](docs/postman/ProofHire.postman_collection.json).
2. Pastikan variable `baseUrl` mengarah ke `http://localhost:3000` (atau URL deployment Vercel).
3. Jalankan request di folder **1. Auth** (`Login Recruiter` / `Login Candidate`) terlebih dahulu — cookie `proofhire_token` otomatis tersimpan di Postman, dan ID (`challengeId`, `stage1Id`, `applicationId`, `submissionId`) terisi otomatis lewat script `Tests`.

---

## Deployment (Vercel + Supabase)

1. Hubungkan repository GitHub ini ke **Vercel**.
2. Isi Environment Variables di Vercel Project Settings sesuai `.env.example`:
   - `DATABASE_URL` (Supabase Transaction Pooler port `6543`, `?pgbouncer=true`)
   - `DIRECT_URL` (Supabase Session/Direct port `5432`)
   - `JWT_SECRET`, `JWT_EXPIRES_IN` (`24h`)
   - `GEMINI_API_KEY`
   - `NEXT_PUBLIC_APP_URL` (URL produksi Vercel, misalnya `https://proofhire.vercel.app`)
3. Pastikan migration (`npx prisma migrate deploy`) dan seed (`npx prisma db seed`) sudah dijalankan ke database Supabase target sebelum deploy.

---

## Pembagian Kontribusi & Riwayat Pull Request

| PR | Branch | Kontributor (Peran) | Ringkasan Kontribusi |
| :--- | :--- | :--- | :--- |
| **#1** | `feat/backend-db-assessment` | **Firman Izzani** (Backend 2) | Initial Prisma migration 8 tabel Milestone 1 & constraint database. |
| **#2** | `feat/frontend-candidate-auth` | **Salsabilla** (Frontend 1) | UI Auth & Candidate Milestone 1. |
| **#3** | `feat/backend-auth-challenge` | **Nyoman Dimas** (Backend 1) | Auth API & Challenge API Milestone 1. |
| **#4** | `feat/backend-db-assessment` | **Firman Izzani** (Backend 2) | Application, Submission, Weighted Assessment Milestone 1. |
| **#5** | `feat/frontend-recruiter` | **Elena Angkawi** (Frontend 2) | UI Recruiter Challenge Create & Assessment Milestone 1. |
| **#6** | `fix/backend-auth-challenge-contract` | **Nyoman Dimas** (Backend 1) | Penyelarasan kontrak Auth & Challenge Milestone 1. |
| **#7** | `feat/integration-candidate-auth` | **Salsabilla** (Frontend 1) | Integrasi Auth & Candidate ke backend asli. |
| **#8** | `feat/integration-recruiter` | **Elena Angkawi** (Frontend 2) | Integrasi Recruiter UI ke backend asli. |
| **#9** | `feat/m2-db-migration` | **Firman Izzani** (Backend 2) | Skema & migration non-destruktif Milestone 2, seed demo multi-tahap, dan setup Vitest. |
| **#10** | `feat/m2-backend-selection` | **Firman Izzani** (Backend 2) | Scoring & decision engine, apply/submit per tahap, assess + transition atomik, progress tracker, audit log, reactivation API, dan unit test. |
| **#11** | `feat/m2-backend-challenge-ai` | **Nyoman Dimas** (Backend 1) | Multi-stage Challenge CRUD & locking (`RUBRIC_LOCKED`, `STAGE_ORDER_LOCKED`), README fetcher, dan AI Summary Google Gemini + cache & fallback. |
| **#12** | `feat/m2-backend-selection-fixes` | **Firman Izzani** (Backend 2) | `SELECT ... FOR UPDATE` lock pada `assessSubmission`, penanganan `P2003`, endpoint `GET /challenges/[id]/submissions` & `GET /submissions/[id]`, dan repo publik `honojs/hono` + `prisma-examples` pada seed. |
| **#13** | `feat/m2-frontend-assessment` | **Salsabilla** (Frontend 2) | UI Assessment multi-tahap, AI Summary panel, Assessment Result Summary, Audit Log timeline, dan Reactivate dialog. |
| **#14** | `feat/m2-frontend-candidate-challenge` | **Elena Angkawi** (Frontend 1) | UI Candidate Challenge detail multi-stage, Progress Tracker & qualitative feedback, submission per tahap, dan form create/edit challenge beserta locking state. |
| **#15** | `fix/m2-unify-recruiter-shell` | **Salsabilla** (Frontend 2) | Penyatuan `<RecruiterShell>` dan penyambungan penuh UI penilaian, hasil, audit, reaktivasi, serta AI Summary ke API backend Milestone 2. |
| **#16** | `fix/m2-frontend-polish` | **Salsabilla** (Frontend 2) | Perbaikan race condition `hydrateSubmissionDetail`, status per-submission pasca reaktivasi (`Boolean(sub.assessment)`), mapping `minimumScore`, `z-index` + padding `AuthShell`/`CandidateChallengesView`, reset dialog reaktivasi, dan logo aset PNG. |
