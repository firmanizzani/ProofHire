# ProofHire — Seleksi Berbasis Karya

Aplikasi web seleksi kandidat berbasis tantangan karya (registrasi dan login, pembuatan tantangan beserta rubrik berbobot, lamaran, pengiriman tautan repositori dan ringkasan, serta penilaian berbobot) untuk **Path Project Software Engineer — Academya Arkavidia 11.0 (Milestone 1 – Kelompok 3)**.

Dibangun dengan **Next.js App Router (TypeScript)**, **Tailwind CSS**, **Prisma ORM**, dan **Supabase PostgreSQL**.

---

## Tech Stack Utama

- **Frontend:** Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS
- **Backend:** Next.js Route Handlers (REST JSON), JWT (`HttpOnly` cookie `proofhire_token`), `bcrypt`, `zod`
- **Database:** Supabase PostgreSQL & Prisma Migrate

---

## Menyiapkan Environment & Migration

1. **Install dependencies** (otomatis menjalankan `prisma generate` melalui script `postinstall`):
   ```bash
   npm install
   ```

2. **Siapkan file `.env` lokal** dari template `.env.example`:
   ```bash
   cp .env.example .env
   ```
   Isi variabel berikut di `.env`:
   - `DATABASE_URL` — Connection string PostgreSQL Supabase (*Transaction Pooler*, port `6543`, `?pgbouncer=true`)
   - `DIRECT_URL` — Connection string PostgreSQL Supabase (*Session Pooler* / *Direct*, port `5432`) untuk Prisma Migrate
   - `JWT_SECRET` — String acak rahasia untuk penandatanganan JWT (24 jam)
   - `JWT_EXPIRES_IN` — `"24h"`
   - `NEXT_PUBLIC_APP_URL` — `"http://localhost:3000"`

3. **Jalankan migration Prisma ke Supabase:**
   - Untuk menerapkan migration yang sudah ada ke database baru/kosong:
     ```bash
     npx prisma migrate deploy
     ```
   - Untuk development (jika ada perubahan baru pada `prisma/schema.prisma`):
     ```bash
     npx prisma migrate dev
     ```
   - Cek status sinkronisasi schema & migration:
     ```bash
     npx prisma migrate status
     ```

---

## Menjalankan Proyek Secara Lokal

Jalankan server development:
```bash
npm run dev
```
Buka [http://localhost:3000](http://localhost:3000) di browser.

Perintah verifikasi tambahan sebelum commit/PR:
```bash
npm run lint
npm run build
```

---

## Menyiapkan Akun Fiktif & Mencoba Alur

Untuk mencoba seluruh siklus seleksi dari awal hingga akhir, siapkan minimal **1 akun `RECRUITER`** dan **1 akun `CANDIDATE`**:

### Opsi 1 — Buat langsung melalui UI / API Registrasi
1. Jalankan aplikasi (`npm run dev`) lalu buka `/register` (`http://localhost:3000/register`).
2. Daftarkan akun **Recruiter** (contoh: `dimas@gmail.com`, password `proofhire`, role `RECRUITER`).
3. Daftarkan akun **Candidate** (contoh: `caca@gmail.com` / `raka@gmail.com`, password `proofhire`, role `CANDIDATE`).
   > Ketentuan password: minimal 8 karakter, maksimal 72 byte.

### Opsi 2 — Contoh Data Uji di Database
Jika menggunakan database Supabase tim yang sudah diisi data contoh (password semua akun: `proofhire`):
- **Recruiter:** `dimas@gmail.com` (Dimas Putra), `dian@gmail.com` (Dian Kusuma)
- **Candidate:** `caca@gmail.com` (Caca Pratama), `raka@gmail.com` (Raka Mahendra), `nadia@gmail.com` (Nadia Putri), `sinta@gmail.com` (Sinta Maharani)

### Alur Pengujian End-to-End
1. **Recruiter** login di `/login` → buat tantangan baru beserta kriteria rubrik berbobot (total bobot wajib `100%`) di `/recruiter/challenges/create`.
2. **Candidate** login di `/login` → lihat daftar tantangan di `/candidate/challenges`, buka detail tantangan, klik **Lamar**, lalu kirim tautan repositori (`http://`/`https://`) dan ringkasan karya.
3. **Recruiter** buka `/recruiter/assessments` → pilih kiriman kandidat, beri nilai integer `1–5` untuk setiap kriteria → sistem menghitung skor akhir berbobot (`Σ (nilai / 5 × bobot)`, dibulatkan *half-up* 1 desimal) dan menyimpannya secara atomik.

---

## Pembagian Kontribusi & Riwayat Pull Request

Seluruh pengerjaan fitur dilakukan melalui branch masing-masing dan digabungkan ke `main` via Pull Request yang telah ditinjau:

| PR | Branch | Kontributor (Peran) | Ringkasan Kontribusi |
| :--- | :--- | :--- | :--- |
| **#1** | `feat/backend-db-assessment` | **Firman Izzani** (Backend 2) | Initial Prisma migration untuk 8 tabel ERD, relasi `ON DELETE RESTRICT`, index `UNIQUE`, 4 SQL `CHECK` constraint, dan `postinstall: prisma generate`. |
| **#2** | `feat/frontend-candidate-auth` | **Salsabilla** (Frontend 1) | Halaman & komponen UI Auth (`/login`, `/register`) dan Candidate (`/candidate/challenges`, `/candidate/challenges/[id]`), serta `api-client.ts`. |
| **#3** | `feat/backend-auth-challenge` | **Nyoman Dimas** (Backend 1) | API Auth (`register`, `login`, `me`), helper JWT/bcrypt (`lib/auth.ts`, `session.ts`), dan implementasi dasar Challenge API. |
| **#4** | `feat/backend-db-assessment` | **Firman Izzani** (Backend 2) | API `apply`, `submit`, dan `assess` dengan validasi Zod, transaksi atomik Prisma, perhitungan skor berbobot, serta penyelarasan tipe & session dengan `main`. |
| **#5** | `feat/frontend-recruiter` | **Elena Angkawi** (Frontend 2) | Halaman & komponen UI Recruiter (`/recruiter/challenges/create`, `/recruiter/assessments`), rubrik berbobot, panel penilaian karya, dan `recruiter-api.ts`. |
| **#6** | `fix/backend-auth-challenge-contract` | **Nyoman Dimas** (Backend 1) | Penyelarasan kontrak Milestone 1 pada Auth (`logout`, TTL 24 jam, `EMAIL_ALREADY_EXISTS`) dan payload lengkap `GET /api/challenges` & `GET /api/challenges/[id]`. |
| **#7** | `feat/integration-candidate-auth` | **Salsabilla** (Frontend 1) | Integrasi UI Auth & Candidate dengan endpoint backend asli (`USE_MOCK_API` nonaktif secara default). |
| **#8** | `feat/integration-recruiter` | **Elena Angkawi** (Frontend 2) | Penyelarasan batas validasi form tantangan recruiter dengan backend dan integrasi penuh alur recruiter. |
