# API Contract — ProofHire Milestone 2

Seluruh endpoint REST JSON berada di bawah prefix `/api` dan mengembalikan amplop respons standar:

- **Sukses:** `{ "success": true, "message"?: string, "data": T }`
- **Gagal:** `{ "success": false, "error": { "code": string, "message": string, "details"?: unknown } }`

Autentikasi menggunakan cookie `HttpOnly` bernama `proofhire_token` (JWT 24 jam).

---

## Daftar Endpoint (19 Operasi)

| Method | Endpoint | Role | Keterangan |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/auth/register` | Public | Registrasi akun baru |
| `POST` | `/api/auth/login` | Public | Login dan set cookie sesi |
| `POST` | `/api/auth/logout` | Authenticated | Hapus cookie sesi |
| `GET` | `/api/auth/me` | Authenticated | Profil user aktif |
| `GET` | `/api/challenges` | Both | Daftar challenge sesuai role |
| `POST` | `/api/challenges` | Recruiter | Buat challenge multi-tahap + rubrik |
| `GET` | `/api/challenges/[id]` | Both | Detail challenge sesuai role |
| `PATCH` | `/api/challenges/[id]` | Recruiter Owner | Update challenge, tambah/hapus/urut tahap |
| `GET` | `/api/challenges/[id]/submissions` | Recruiter Owner | Daftar karya per tahap (opsional `?stageId=`) |
| `POST` | `/api/challenges/[id]/apply` | Candidate | Lamar challenge (aktif di tahap 1) |
| `GET` | `/api/applications` | Candidate | Daftar lamaran milik kandidat sendiri |
| `GET` | `/api/applications/[id]` | Owner (Both) | Detail lamaran sesuai role |
| `POST` | `/api/applications/[id]/submit` | Candidate Owner | Kirim karya pada tahap aktif |
| `GET` | `/api/applications/[id]/progress` | Candidate Owner | Progress tracker + feedback kualitatif |
| `GET` | `/api/applications/[id]/audit-logs` | Recruiter Owner | Timeline riwayat status & reaktivasi |
| `POST` | `/api/applications/[id]/reactivate` | Recruiter Owner | Aktifkan ulang lamaran `GUGUR` |
| `GET` | `/api/submissions/[id]` | Recruiter Owner | Detail satu submission + rubrik + AI |
| `POST` | `/api/submissions/[id]/assess` | Recruiter Owner | Simpan nilai rubrik + keputusan atomik |
| `GET` | `/api/submissions/[id]/ai-summary` | Recruiter Owner | Baca AI Summary tersimpan (`NOT_GENERATED` jika belum ada) |
| `POST` | `/api/submissions/[id]/ai-summary` | Recruiter Owner | Generate / regenerate AI Summary (`503` fallback jika gagal) |

> Catatan: `/api/submissions/[id]/ai-summary` memiliki dua method (`GET` & `POST`), sehingga total operasi API yang aktif berjumlah **20 handler**.

---

## 1. Auth

### `POST /api/auth/register` (`201`)
- **Body:** `{ name: string (1..100), email: string, password: string (8 char, max 72 byte), role: "CANDIDATE" | "RECRUITER" }`
- **Error:** `409 EMAIL_ALREADY_EXISTS`, `400 VALIDATION_ERROR`

### `POST /api/auth/login` (`200`)
- **Body:** `{ email: string, password: string }`
- **Response:** `{ user: { id, name, email, role } }` + `Set-Cookie: proofhire_token`

### `POST /api/auth/logout` (`200`) & `GET /api/auth/me` (`200`)
- Mengelola dan memeriksa sesi user saat ini (`401 UNAUTHORIZED` jika belum login).

---

## 2. Challenge Management

### `POST /api/challenges` (`201`, Recruiter)
- **Body:**
  ```json
  {
    "title": "Backend Selection Engine Multi-Stage",
    "position": "Backend Engineer",
    "description": "Deskripsi tantangan.",
    "stages": [
      {
        "name": "Tahap 1: Penyaringan Arsitektur",
        "order": 1,
        "instructions": "Instruksi tahap 1",
        "passingThreshold": 70,
        "criteria": [
          { "name": "Desain API", "weight": 50, "minimumScore": 3 },
          { "name": "Skema Database", "weight": 50, "minimumScore": 3 }
        ]
      }
    ]
  }
  ```
- **Aturan:** minimal 1 tahap (`1..20`), `order` berurutan `1..n`, `passingThreshold` `0..100` (maks 2 desimal), minimal 2 kriteria per tahap, total `weight` tiap tahap = `100`, `minimumScore` bulat `1..5`.

### `PATCH /api/challenges/[id]` (`200`, Recruiter Owner)
- **Body:** mendukung update sebagian (`title`, `position`, `description`, `stages[]`, `removeStageIds[]`).
- **Penguncian:**
  - `409 RUBRIC_LOCKED` bila `rubricLockedAt !== null` pada tahap yang diubah rubriknya (`passingThreshold` atau `criteria`). Nama & instruksi tahap tetap bisa diubah.
  - `409 STAGE_ORDER_LOCKED` bila challenge sudah memiliki pelamar dan terjadi penambahan, penghapusan, atau perubahan urutan tahap.

### `GET /api/challenges` & `GET /api/challenges/[id]` (`200`)
- **Recruiter:** menerima challenge miliknya lengkap dengan `stages[]`, `isRubricLocked`, `isStageOrderLocked`, `criteria[]` (`weight`, `minimumScore`), `passingThreshold`.
- **Candidate:** tidak pernah menerima `passingThreshold`, `criteria`, `weight`, `minimumScore`, atau `rubricLockedAt`. Pada `GET /api/challenges`, menyertakan ringkasan `application` (`id`, `overallStatus`, `activeStageId`, `currentStage`) jika sudah melamar.

### `GET /api/challenges/[id]/submissions` (`200`, Recruiter Owner)
- Query opsional: `?stageId=<uuid>` (`400` jika UUID tidak valid, `404 STAGE_NOT_FOUND` jika stage bukan milik challenge).
- **Response `data`:**
  ```json
  {
    "challengeId": "uuid",
    "title": "...",
    "position": "...",
    "stages": [
      {
        "id": "uuid",
        "stageNumber": 1,
        "name": "Tahap 1",
        "passingThreshold": 70,
        "rubricLocked": true,
        "submissions": [
          {
            "id": "uuid",
            "applicationId": "uuid",
            "stageId": "uuid",
            "attemptNo": 1,
            "repositoryUrl": "https://github.com/...",
            "summary": "...",
            "submittedAt": "2026-12-23T10:30:00.000Z",
            "stageStatus": "MENUNGGU_PENILAIAN",
            "stageOutcome": null,
            "overallStatus": "BERJALAN",
            "candidate": { "id": "uuid", "name": "...", "email": "..." },
            "assessmentStatus": "PENDING",
            "assessment": null,
            "aiSummary": null
          }
        ]
      }
    ]
  }
  ```

---

## 3. Application, Submission & Progress

### `POST /api/challenges/[id]/apply` (`201`, Candidate)
- Tanpa body. Mengunci kandidat pada tahap 1 (`activeStageId`, `overallStatus: "BERJALAN"`), membuat semua baris `application_stages` (`BELUM_KIRIM`), serta mencatat audit `APPLICATION_CREATED`.
- **Error:** `409 ALREADY_APPLIED` bila sudah pernah melamar, `409 STAGE_NOT_FOUND` bila susunan tahap berubah bersamaan.

### `POST /api/applications/[id]/submit` (`201`, Candidate Owner)
- **Body:** `{ stageId?: uuid, repositoryUrl: string (http/https valid), summary: string (1..1000) }`
- Diizinkan hanya saat `overallStatus === "BERJALAN"`, `activeStageId` sesuai, dan status tahap aktif `BELUM_KIRIM`. Mengubah status tahap menjadi `MENUNGGU_PENILAIAN` dan menaikkan `attemptNo`.

### `GET /api/applications` (`200`, Candidate) & `GET /api/applications/[id]` (`200`, Owner)
- **Candidate:** tidak menerima skor mentah, bobot, `passingThreshold`, maupun `minimumScore`.
- **Recruiter Owner:** menerima semua `stages[]` beserta `criteria[]` (`minimumScore`), `submissions[]` (terurut `attemptNo desc`), dan `assessment` (`finalScore`, `decision`, `reason`, `scores[]`).

### `GET /api/applications/[id]/progress` (`200`, Candidate Owner)
- Mengembalikan status lamaran (`overallStatus`), `activeStageId`, `currentStage`, `totalStages`, dan tiap stage (`status`, `outcome`, `isLocked`, serta `feedback` kualitatif saat `DINILAI`: `5 -> Sangat Baik`, `4 -> Baik`, `3 -> Cukup`, `1–2 -> Kurang`).

---

## 4. Assessment, Audit & Reactivation

### `GET /api/submissions/[id]` (`200`, Recruiter Owner)
- Mengembalikan detail 1 submission lengkap dengan `candidate`, `challenge`, `stage` (beserta `criteria[]`), `assessment`, dan `aiSummary`.

### `POST /api/submissions/[id]/assess` (`201`, Recruiter Owner)
- **Body:** `{ scores: [{ criterionId: uuid, score: int 1..5 }] }`
- Perhitungan dilakukan sepenuhnya di server dengan kunci baris `stages` (`ORDER BY "id" FOR UPDATE`) dan `applications` (`FOR UPDATE`):
  - `finalScore = Σ (score / 5 × weight)` (dibulatkan 1 desimal).
  - `LULUS` hanya jika `finalScore >= passingThreshold` dan semua `score >= minimumScore`.
  - Otomatis mengunci `rubricLockedAt`, menaikkan `activeStageId` ke tahap berikutnya (atau `overallStatus = "DITERIMA"` di tahap akhir / `"GUGUR"` bila gagal), serta menulis `AuditLog`.
- **Response `data`:** `{ id, assessmentId, submissionId, recruiterId, totalScore, finalScore, passingThreshold, decision, reason, overallStatus, assessedStageStatus: "DINILAI", nextStageId, nextStageStatus, scores, assessedAt }`.

### `GET /api/applications/[id]/audit-logs` (`200`, Recruiter Owner)
- Mengembalikan array `AuditLogItem[]`: `{ id, applicationId, actorId, actorType ("SYSTEM" | "RECRUITER"), action, beforeStatus, afterStatus, fromStageId, toStageId, reason, createdAt }`.

### `POST /api/applications/[id]/reactivate` (`200`, Recruiter Owner)
- **Body:** `{ reason: string (1..1000, wajib) }`
- Diizinkan hanya saat `overallStatus === "GUGUR"`. Mengubah `overallStatus` ke `BERJALAN`, membuka kembali tahap gagal (`status = "BELUM_KIRIM"`, `outcome = null`), menulis audit `APPLICATION_REACTIVATED`, dan mempertahankan riwayat submission/assessment lama.
- **Response `data`:** `{ applicationId, overallStatus: "BERJALAN", activeStageId, stageStatus: "BELUM_KIRIM" }`.

---

## 5. AI Summary

### `GET /api/submissions/[id]/ai-summary` (`200`, Recruiter Owner)
- Membaca cache database tanpa memanggil Gemini:
  - Jika belum dibuat: `{ status: "NOT_GENERATED", originalSummary }`.
  - Jika tersedia: `{ status: "AVAILABLE", techStack, claimedFeatures, verificationItems, generatedAt }`.

### `POST /api/submissions/[id]/ai-summary` (`200` / `503`, Recruiter Owner)
- **Body (opsional):** `{ regenerate?: boolean }` (default `false`).
- **Sukses (`200`):** `{ success: true, message: "Ringkasan AI tersedia.", data: { status: "AVAILABLE", techStack, claimedFeatures, verificationItems, generatedAt } }`.
- **Fallback (`503`):**
  ```json
  {
    "success": false,
    "message": "Ringkasan AI tidak tersedia.",
    "error": { "code": "AI_UNAVAILABLE", "message": "Ringkasan AI tidak tersedia." },
    "data": {
      "status": "UNAVAILABLE",
      "reason": "README_NOT_FOUND",
      "originalSummary": "Ringkasan asli kandidat.",
      "canRetry": true
    }
  }
  ```
  Nilai `reason`: `INVALID_REPOSITORY_URL` (`canRetry: false`), `README_NOT_FOUND`, `README_FETCH_FAILED`, `AI_FAILED`. Regenerate yang gagal tetap menjaga ringkasan lama di database.
