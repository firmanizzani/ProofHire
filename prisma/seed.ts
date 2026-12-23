import { Prisma, PrismaClient } from "@prisma/client";
import bcrypt from "bcrypt";

const prisma = new PrismaClient();

async function ensureUser(
  name: string,
  email: string,
  role: "CANDIDATE" | "RECRUITER",
  passwordHash: string
) {
  return prisma.user.upsert({
    where: { email },
    update: {},
    create: { name, email, passwordHash, role },
  });
}

async function main() {
  const passwordHash = await bcrypt.hash("proofhire", 10);

  const dimas = await ensureUser(
    "Dimas Putra",
    "dimas@gmail.com",
    "RECRUITER",
    passwordHash
  );
  const dian = await ensureUser(
    "Dian Kusuma",
    "dian@gmail.com",
    "RECRUITER",
    passwordHash
  );
  const caca = await ensureUser(
    "Caca Pratama",
    "caca@gmail.com",
    "CANDIDATE",
    passwordHash
  );
  const raka = await ensureUser(
    "Raka Mahendra",
    "raka@gmail.com",
    "CANDIDATE",
    passwordHash
  );
  const nadia = await ensureUser(
    "Nadia Putri",
    "nadia@gmail.com",
    "CANDIDATE",
    passwordHash
  );
  const sinta = await ensureUser(
    "Sinta Maharani",
    "sinta@gmail.com",
    "CANDIDATE",
    passwordHash
  );
  const cacabilla = await ensureUser(
    "caca",
    "cacabilla@gmail.com",
    "CANDIDATE",
    passwordHash
  );
  const uta = await ensureUser(
    "uta",
    "uta@gmail.com",
    "RECRUITER",
    passwordHash
  );

  // Seed multi-stage demo challenge if it does not exist yet
  const multiStageTitle = "Backend Selection Engine Multi-Stage";
  let multiChallenge = await prisma.challenge.findFirst({
    where: { recruiterId: dimas.id, title: multiStageTitle },
    include: {
      stages: {
        orderBy: { stageNumber: "asc" },
        include: { criteria: true },
      },
    },
  });

  if (!multiChallenge) {
    multiChallenge = await prisma.challenge.create({
      data: {
        recruiterId: dimas.id,
        title: multiStageTitle,
        position: "Backend Engineer",
        description:
          "Tantangan dua tahap untuk menguji desain REST API dan implementasi transaksi database relasional.",
        stages: {
          create: [
            {
              stageNumber: 1,
              name: "Tahap 1: Penyaringan Arsitektur",
              instructions:
                "Rancang skema database relasional dan kontrak REST API dalam repositori GitHub.",
              passingThreshold: new Prisma.Decimal("70.00"),
              rubricLockedAt: new Date(),
              criteria: {
                create: [
                  { name: "Desain API", weight: 50, minimumScore: 3 },
                  { name: "Skema Database", weight: 50, minimumScore: 3 },
                ],
              },
            },
            {
              stageNumber: 2,
              name: "Tahap 2: Implementasi Teknis",
              instructions:
                "Implementasikan endpoint, validasi Zod, transaksi Prisma, serta unit test Vitest.",
              passingThreshold: new Prisma.Decimal("80.00"),
              rubricLockedAt: new Date(),
              criteria: {
                create: [
                  { name: "Fungsionalitas", weight: 40, minimumScore: 3 },
                  { name: "Kualitas Kode", weight: 30, minimumScore: 3 },
                  { name: "Pengujian", weight: 30, minimumScore: 3 },
                ],
              },
            },
          ],
        },
      },
      include: {
        stages: {
          orderBy: { stageNumber: "asc" },
          include: { criteria: true },
        },
      },
    });
  }

  const stage1 = multiChallenge.stages[0];
  const stage2 = multiChallenge.stages[1];
  const s1Crit = Object.fromEntries(stage1.criteria.map((c) => [c.name, c]));
  const s2Crit = Object.fromEntries(stage2.criteria.map((c) => [c.name, c]));

  // 1) Raka -> DITERIMA (lulus stage 1 & stage 2)
  const existingRakaApp = await prisma.application.findUnique({
    where: {
      candidateId_challengeId: {
        candidateId: raka.id,
        challengeId: multiChallenge.id,
      },
    },
  });
  if (!existingRakaApp) {
    const appRaka = await prisma.application.create({
      data: {
        candidateId: raka.id,
        challengeId: multiChallenge.id,
        activeStageId: null,
        overallStatus: "DITERIMA",
      },
    });
    const as1 = await prisma.applicationStage.create({
      data: {
        applicationId: appRaka.id,
        stageId: stage1.id,
        status: "DINILAI",
        outcome: "LULUS",
      },
    });
    const sub1 = await prisma.submission.create({
      data: {
        applicationStageId: as1.id,
        repositoryUrl: "https://github.com/rakamahendra/proofhire-stage1",
        summary: "Desain ERD 11 entitas dan API contract REST JSON.",
        attemptNo: 1,
      },
    });
    await prisma.assessment.create({
      data: {
        submissionId: sub1.id,
        recruiterId: dimas.id,
        finalScore: new Prisma.Decimal("90.0"),
        decision: "LULUS",
        reason: "Memenuhi threshold dan seluruh minimum score tahap 1.",
        scores: {
          create: [
            { criterionId: s1Crit["Desain API"].id, score: 5 },
            { criterionId: s1Crit["Skema Database"].id, score: 4 },
          ],
        },
      },
    });
    const as2 = await prisma.applicationStage.create({
      data: {
        applicationId: appRaka.id,
        stageId: stage2.id,
        status: "DINILAI",
        outcome: "LULUS",
      },
    });
    const sub2 = await prisma.submission.create({
      data: {
        applicationStageId: as2.id,
        repositoryUrl: "https://github.com/rakamahendra/proofhire-stage2",
        summary: "Implementasi engine transaksi Prisma dan unit test Vitest.",
        attemptNo: 1,
      },
    });
    await prisma.assessment.create({
      data: {
        submissionId: sub2.id,
        recruiterId: dimas.id,
        finalScore: new Prisma.Decimal("86.0"),
        decision: "LULUS",
        reason: "Lulus seluruh tahapan seleksi.",
        scores: {
          create: [
            { criterionId: s2Crit["Fungsionalitas"].id, score: 5 },
            { criterionId: s2Crit["Kualitas Kode"].id, score: 4 },
            { criterionId: s2Crit["Pengujian"].id, score: 4 },
          ],
        },
      },
    });
    await prisma.aISummary.create({
      data: {
        submissionId: sub2.id,
        techStack: ["Next.js", "TypeScript", "Prisma", "PostgreSQL", "Vitest"],
        claimedFeatures: [
          "Weighted scoring engine",
          "Atomic stage transition",
          "Audit trail logging",
        ],
        verificationItems: [
          "Pastikan coverage edge case pembulatan",
          "Cek rollback transaksi saat error",
        ],
      },
    });
    await prisma.auditLog.createMany({
      data: [
        {
          applicationId: appRaka.id,
          actorId: raka.id,
          actorType: "SYSTEM",
          action: "APPLICATION_CREATED",
          beforeStatus: null,
          afterStatus: "BERJALAN",
          fromStageId: null,
          toStageId: stage1.id,
          reason: "Kandidat melamar pada tantangan.",
        },
        {
          applicationId: appRaka.id,
          actorId: dimas.id,
          actorType: "SYSTEM",
          action: "STAGE_ADVANCED",
          beforeStatus: "BERJALAN",
          afterStatus: "BERJALAN",
          fromStageId: stage1.id,
          toStageId: stage2.id,
          reason: "Syarat lulus tahap 1 terpenuhi.",
        },
        {
          applicationId: appRaka.id,
          actorId: dimas.id,
          actorType: "SYSTEM",
          action: "APPLICATION_ACCEPTED",
          beforeStatus: "BERJALAN",
          afterStatus: "DITERIMA",
          fromStageId: stage2.id,
          toStageId: null,
          reason: "Lulus seluruh tahapan seleksi.",
        },
      ],
    });
  }

  // 2) Caca -> GUGUR di tahap 1 (minimum score tidak terpenuhi)
  const existingCacaApp = await prisma.application.findUnique({
    where: {
      candidateId_challengeId: {
        candidateId: caca.id,
        challengeId: multiChallenge.id,
      },
    },
  });
  if (!existingCacaApp) {
    const appCaca = await prisma.application.create({
      data: {
        candidateId: caca.id,
        challengeId: multiChallenge.id,
        activeStageId: stage1.id,
        overallStatus: "GUGUR",
      },
    });
    const as1 = await prisma.applicationStage.create({
      data: {
        applicationId: appCaca.id,
        stageId: stage1.id,
        status: "DINILAI",
        outcome: "GUGUR",
      },
    });
    await prisma.applicationStage.create({
      data: {
        applicationId: appCaca.id,
        stageId: stage2.id,
        status: "BELUM_KIRIM",
        outcome: null,
      },
    });
    const sub1 = await prisma.submission.create({
      data: {
        applicationStageId: as1.id,
        repositoryUrl: "https://github.com/cacapratama/proofhire-stage1",
        summary: "Rancangan awal API tanpa detail constraint relasi database.",
        attemptNo: 1,
      },
    });
    await prisma.assessment.create({
      data: {
        submissionId: sub1.id,
        recruiterId: dimas.id,
        finalScore: new Prisma.Decimal("70.0"),
        decision: "GUGUR",
        reason: "Minimum score Skema Database tidak terpenuhi.",
        scores: {
          create: [
            { criterionId: s1Crit["Desain API"].id, score: 5 },
            { criterionId: s1Crit["Skema Database"].id, score: 2 },
          ],
        },
      },
    });
    await prisma.auditLog.createMany({
      data: [
        {
          applicationId: appCaca.id,
          actorId: caca.id,
          actorType: "SYSTEM",
          action: "APPLICATION_CREATED",
          beforeStatus: null,
          afterStatus: "BERJALAN",
          fromStageId: null,
          toStageId: stage1.id,
          reason: "Kandidat melamar pada tantangan.",
        },
        {
          applicationId: appCaca.id,
          actorId: dimas.id,
          actorType: "SYSTEM",
          action: "APPLICATION_FAILED",
          beforeStatus: "BERJALAN",
          afterStatus: "GUGUR",
          fromStageId: stage1.id,
          toStageId: stage1.id,
          reason: "Minimum score Skema Database tidak terpenuhi.",
        },
      ],
    });
  }

  // 3) Nadia -> BERJALAN di tahap 2 (MENUNGGU_PENILAIAN)
  const existingNadiaApp = await prisma.application.findUnique({
    where: {
      candidateId_challengeId: {
        candidateId: nadia.id,
        challengeId: multiChallenge.id,
      },
    },
  });
  if (!existingNadiaApp) {
    const appNadia = await prisma.application.create({
      data: {
        candidateId: nadia.id,
        challengeId: multiChallenge.id,
        activeStageId: stage2.id,
        overallStatus: "BERJALAN",
      },
    });
    const as1 = await prisma.applicationStage.create({
      data: {
        applicationId: appNadia.id,
        stageId: stage1.id,
        status: "DINILAI",
        outcome: "LULUS",
      },
    });
    const sub1 = await prisma.submission.create({
      data: {
        applicationStageId: as1.id,
        repositoryUrl: "https://github.com/nadiaputri/proofhire-stage1",
        summary: "Skema ERD ternormalisasi dan API contract lengkap.",
        attemptNo: 1,
      },
    });
    await prisma.assessment.create({
      data: {
        submissionId: sub1.id,
        recruiterId: dimas.id,
        finalScore: new Prisma.Decimal("80.0"),
        decision: "LULUS",
        reason: "Memenuhi threshold dan seluruh minimum score tahap 1.",
        scores: {
          create: [
            { criterionId: s1Crit["Desain API"].id, score: 4 },
            { criterionId: s1Crit["Skema Database"].id, score: 4 },
          ],
        },
      },
    });
    const as2 = await prisma.applicationStage.create({
      data: {
        applicationId: appNadia.id,
        stageId: stage2.id,
        status: "MENUNGGU_PENILAIAN",
        outcome: null,
      },
    });
    await prisma.submission.create({
      data: {
        applicationStageId: as2.id,
        repositoryUrl: "https://github.com/honojs/hono",
        summary: "Implementasi REST API tahap 2 menunggu review recruiter.",
        attemptNo: 1,
      },
    });
    await prisma.auditLog.createMany({
      data: [
        {
          applicationId: appNadia.id,
          actorId: nadia.id,
          actorType: "SYSTEM",
          action: "APPLICATION_CREATED",
          beforeStatus: null,
          afterStatus: "BERJALAN",
          fromStageId: null,
          toStageId: stage1.id,
          reason: "Kandidat melamar pada tantangan.",
        },
        {
          applicationId: appNadia.id,
          actorId: dimas.id,
          actorType: "SYSTEM",
          action: "STAGE_ADVANCED",
          beforeStatus: "BERJALAN",
          afterStatus: "BERJALAN",
          fromStageId: stage1.id,
          toStageId: stage2.id,
          reason: "Syarat lulus tahap 1 terpenuhi.",
        },
      ],
    });
  }

  // 4) Challenge multi-stage milik Uta (uta@gmail.com) untuk data akun tambahan
  const utaChallengeTitle = "API Gateway & Rate Limiter Multi-Stage";
  let utaChallenge = await prisma.challenge.findFirst({
    where: { recruiterId: uta.id, title: utaChallengeTitle },
    include: {
      stages: {
        orderBy: { stageNumber: "asc" },
        include: { criteria: true },
      },
    },
  });

  if (!utaChallenge) {
    utaChallenge = await prisma.challenge.create({
      data: {
        recruiterId: uta.id,
        title: utaChallengeTitle,
        position: "Backend Engineer",
        description:
          "Tantangan dua tahap untuk merancang dan mengimplementasikan API Gateway dengan rate limiter.",
        stages: {
          create: [
            {
              stageNumber: 1,
              name: "Tahap 1: Desain Arsitektur Gateway",
              instructions:
                "Susun arsitektur routing, skema konfigurasi, dan spesifikasi endpoint.",
              passingThreshold: new Prisma.Decimal("70.00"),
              rubricLockedAt: new Date(),
              criteria: {
                create: [
                  { name: "Desain Routing", weight: 50, minimumScore: 3 },
                  { name: "Keamanan & Rate Limit", weight: 50, minimumScore: 3 },
                ],
              },
            },
            {
              stageNumber: 2,
              name: "Tahap 2: Implementasi & Uji Beban",
              instructions:
                "Implementasikan middleware rate limiter beserta unit test dan dokumentasi.",
              passingThreshold: new Prisma.Decimal("75.00"),
              rubricLockedAt: new Date(),
              criteria: {
                create: [
                  { name: "Fungsionalitas", weight: 50, minimumScore: 3 },
                  { name: "Pengujian & Observability", weight: 50, minimumScore: 3 },
                ],
              },
            },
          ],
        },
      },
      include: {
        stages: {
          orderBy: { stageNumber: "asc" },
          include: { criteria: true },
        },
      },
    });
  }

  const uStage1 = utaChallenge.stages[0];
  const uStage2 = utaChallenge.stages[1];
  const uS1Crit = Object.fromEntries(uStage1.criteria.map((c) => [c.name, c]));
  const uS2Crit = Object.fromEntries(uStage2.criteria.map((c) => [c.name, c]));

  // 4a) cacabilla@gmail.com -> Lulus tahap 1, sempat GUGUR di tahap 2, direaktivasi, lalu submit ulang (attempt 2)
  const existingCacabillaApp = await prisma.application.findUnique({
    where: {
      candidateId_challengeId: {
        candidateId: cacabilla.id,
        challengeId: utaChallenge.id,
      },
    },
  });
  if (!existingCacabillaApp) {
    const appCacabilla = await prisma.application.create({
      data: {
        candidateId: cacabilla.id,
        challengeId: utaChallenge.id,
        activeStageId: uStage2.id,
        overallStatus: "BERJALAN",
      },
    });
    const uAs1 = await prisma.applicationStage.create({
      data: {
        applicationId: appCacabilla.id,
        stageId: uStage1.id,
        status: "DINILAI",
        outcome: "LULUS",
      },
    });
    const uSub1 = await prisma.submission.create({
      data: {
        applicationStageId: uAs1.id,
        repositoryUrl: "https://github.com/cacabilla/api-gateway-stage1",
        summary: "Dokumen arsitektur gateway dan strategi token bucket rate limiting.",
        attemptNo: 1,
      },
    });
    await prisma.assessment.create({
      data: {
        submissionId: uSub1.id,
        recruiterId: uta.id,
        finalScore: new Prisma.Decimal("80.0"),
        decision: "LULUS",
        reason: "Desain routing dan strategi rate limiting sudah memenuhi standar.",
        scores: {
          create: [
            { criterionId: uS1Crit["Desain Routing"].id, score: 4 },
            { criterionId: uS1Crit["Keamanan & Rate Limit"].id, score: 4 },
          ],
        },
      },
    });

    const uAs2 = await prisma.applicationStage.create({
      data: {
        applicationId: appCacabilla.id,
        stageId: uStage2.id,
        status: "MENUNGGU_PENILAIAN",
        outcome: null,
      },
    });
    const uSub2Attempt1 = await prisma.submission.create({
      data: {
        applicationStageId: uAs2.id,
        repositoryUrl: "https://github.com/cacabilla/api-gateway-stage2",
        summary: "Implementasi awal rate limiter (belum ada unit test).",
        attemptNo: 1,
      },
    });
    await prisma.assessment.create({
      data: {
        submissionId: uSub2Attempt1.id,
        recruiterId: uta.id,
        finalScore: new Prisma.Decimal("60.0"),
        decision: "GUGUR",
        reason: "Skor total dan minimum Pengujian & Observability belum terpenuhi.",
        scores: {
          create: [
            { criterionId: uS2Crit["Fungsionalitas"].id, score: 4 },
            { criterionId: uS2Crit["Pengujian & Observability"].id, score: 2 },
          ],
        },
      },
    });
    await prisma.aISummary.create({
      data: {
        submissionId: uSub2Attempt1.id,
        techStack: ["Node.js", "TypeScript", "Redis"],
        claimedFeatures: ["Token bucket middleware", "Per-IP rate limiting"],
        verificationItems: [
          "Tambahkan unit test untuk skenario burst traffic",
          "Pastikan header Retry-After dikembalikan saat 429",
        ],
      },
    });
    await prisma.submission.create({
      data: {
        applicationStageId: uAs2.id,
        repositoryUrl: "https://github.com/prisma/prisma-examples",
        summary: "Perbaikan pasca reaktivasi dengan unit test Vitest dan header Retry-After.",
        attemptNo: 2,
      },
    });
    await prisma.auditLog.createMany({
      data: [
        {
          applicationId: appCacabilla.id,
          actorId: cacabilla.id,
          actorType: "SYSTEM",
          action: "APPLICATION_CREATED",
          beforeStatus: null,
          afterStatus: "BERJALAN",
          fromStageId: null,
          toStageId: uStage1.id,
          reason: "Kandidat melamar pada tantangan.",
        },
        {
          applicationId: appCacabilla.id,
          actorId: uta.id,
          actorType: "SYSTEM",
          action: "STAGE_ADVANCED",
          beforeStatus: "BERJALAN",
          afterStatus: "BERJALAN",
          fromStageId: uStage1.id,
          toStageId: uStage2.id,
          reason: "Syarat lulus tahap 1 terpenuhi.",
        },
        {
          applicationId: appCacabilla.id,
          actorId: uta.id,
          actorType: "SYSTEM",
          action: "APPLICATION_FAILED",
          beforeStatus: "BERJALAN",
          afterStatus: "GUGUR",
          fromStageId: uStage2.id,
          toStageId: uStage2.id,
          reason: "Minimum score Pengujian & Observability tidak terpenuhi.",
        },
        {
          applicationId: appCacabilla.id,
          actorId: uta.id,
          actorType: "RECRUITER",
          action: "APPLICATION_REACTIVATED",
          beforeStatus: "GUGUR",
          afterStatus: "BERJALAN",
          fromStageId: uStage2.id,
          toStageId: uStage2.id,
          reason: "Kesempatan perbaikan unit test dan observabilitas.",
        },
      ],
    });
  }

  // 4b) sinta@gmail.com -> BERJALAN di tahap 1 (BELUM_KIRIM)
  const existingSintaApp = await prisma.application.findUnique({
    where: {
      candidateId_challengeId: {
        candidateId: sinta.id,
        challengeId: utaChallenge.id,
      },
    },
  });
  if (!existingSintaApp) {
    const appSinta = await prisma.application.create({
      data: {
        candidateId: sinta.id,
        challengeId: utaChallenge.id,
        activeStageId: uStage1.id,
        overallStatus: "BERJALAN",
      },
    });
    await prisma.applicationStage.createMany({
      data: [
        {
          applicationId: appSinta.id,
          stageId: uStage1.id,
          status: "BELUM_KIRIM",
          outcome: null,
        },
        {
          applicationId: appSinta.id,
          stageId: uStage2.id,
          status: "BELUM_KIRIM",
          outcome: null,
        },
      ],
    });
    await prisma.auditLog.create({
      data: {
        applicationId: appSinta.id,
        actorId: sinta.id,
        actorType: "SYSTEM",
        action: "APPLICATION_CREATED",
        beforeStatus: null,
        afterStatus: "BERJALAN",
        fromStageId: null,
        toStageId: uStage1.id,
        reason: "Kandidat melamar pada tantangan.",
      },
    });
  }

  // 5) Challenge multi-stage (3 tahap) milik Dian (dian@gmail.com) agar semua recruiter & kandidat punya variasi multi-stage
  const dianChallengeTitle = "Sistem Inventaris Gudang Multi-Stage";
  let dianChallenge = await prisma.challenge.findFirst({
    where: { recruiterId: dian.id, title: dianChallengeTitle },
    include: {
      stages: {
        orderBy: { stageNumber: "asc" },
        include: { criteria: true },
      },
    },
  });

  if (!dianChallenge) {
    dianChallenge = await prisma.challenge.create({
      data: {
        recruiterId: dian.id,
        title: dianChallengeTitle,
        position: "Fullstack Engineer",
        description:
          "Tantangan tiga tahap membangun sistem inventaris gudang dari perancangan DB, API, hingga pengujian.",
        stages: {
          create: [
            {
              stageNumber: 1,
              name: "Tahap 1: Perancangan Skema & ERD",
              instructions: "Rancang skema database stok barang dan histori mutasi.",
              passingThreshold: new Prisma.Decimal("70.00"),
              rubricLockedAt: new Date(),
              criteria: {
                create: [
                  { name: "Normalisasi Skema", weight: 50, minimumScore: 3 },
                  { name: "Integritas Relasi", weight: 50, minimumScore: 3 },
                ],
              },
            },
            {
              stageNumber: 2,
              name: "Tahap 2: Implementasi REST API",
              instructions: "Implementasikan endpoint CRUD stok dan transaksi mutasi atomik.",
              passingThreshold: new Prisma.Decimal("75.00"),
              rubricLockedAt: new Date(),
              criteria: {
                create: [
                  { name: "Fungsionalitas API", weight: 60, minimumScore: 3 },
                  { name: "Validasi & Error Handling", weight: 40, minimumScore: 3 },
                ],
              },
            },
            {
              stageNumber: 3,
              name: "Tahap 3: Integrasi UI & Pengujian",
              instructions: "Hubungkan antarmuka gudang dan lengkapi unit/integration test.",
              passingThreshold: new Prisma.Decimal("80.00"),
              rubricLockedAt: new Date(),
              criteria: {
                create: [
                  { name: "Integrasi End-to-End", weight: 50, minimumScore: 3 },
                  { name: "Cakupan Pengujian", weight: 50, minimumScore: 3 },
                ],
              },
            },
          ],
        },
      },
      include: {
        stages: {
          orderBy: { stageNumber: "asc" },
          include: { criteria: true },
        },
      },
    });
  }

  const dStage1 = dianChallenge.stages[0];
  const dStage2 = dianChallenge.stages[1];
  const dStage3 = dianChallenge.stages[2];
  const dS1Crit = Object.fromEntries(dStage1.criteria.map((c) => [c.name, c]));
  const dS2Crit = Object.fromEntries(dStage2.criteria.map((c) => [c.name, c]));
  const dS3Crit = Object.fromEntries(dStage3.criteria.map((c) => [c.name, c]));

  // 5a) cacabilla@gmail.com -> DITERIMA (lulus semua 3 tahap)
  const existingCacabillaDian = await prisma.application.findUnique({
    where: {
      candidateId_challengeId: {
        candidateId: cacabilla.id,
        challengeId: dianChallenge.id,
      },
    },
  });
  if (!existingCacabillaDian) {
    const app = await prisma.application.create({
      data: {
        candidateId: cacabilla.id,
        challengeId: dianChallenge.id,
        activeStageId: null,
        overallStatus: "DITERIMA",
      },
    });
    const as1 = await prisma.applicationStage.create({
      data: { applicationId: app.id, stageId: dStage1.id, status: "DINILAI", outcome: "LULUS" },
    });
    const sub1 = await prisma.submission.create({
      data: {
        applicationStageId: as1.id,
        repositoryUrl: "https://github.com/cacabilla/gudang-stage1",
        summary: "ERD dan migrasi Prisma untuk stok gudang.",
        attemptNo: 1,
      },
    });
    await prisma.assessment.create({
      data: {
        submissionId: sub1.id,
        recruiterId: dian.id,
        finalScore: new Prisma.Decimal("80.0"),
        decision: "LULUS",
        reason: "Skema rapi dan constraint lengkap.",
        scores: {
          create: [
            { criterionId: dS1Crit["Normalisasi Skema"].id, score: 4 },
            { criterionId: dS1Crit["Integritas Relasi"].id, score: 4 },
          ],
        },
      },
    });
    const as2 = await prisma.applicationStage.create({
      data: { applicationId: app.id, stageId: dStage2.id, status: "DINILAI", outcome: "LULUS" },
    });
    const sub2 = await prisma.submission.create({
      data: {
        applicationStageId: as2.id,
        repositoryUrl: "https://github.com/cacabilla/gudang-stage2",
        summary: "REST API mutasi stok dengan transaksi atomik.",
        attemptNo: 1,
      },
    });
    await prisma.assessment.create({
      data: {
        submissionId: sub2.id,
        recruiterId: dian.id,
        finalScore: new Prisma.Decimal("88.0"),
        decision: "LULUS",
        reason: "Validasi input dan transaksi berjalan baik.",
        scores: {
          create: [
            { criterionId: dS2Crit["Fungsionalitas API"].id, score: 5 },
            { criterionId: dS2Crit["Validasi & Error Handling"].id, score: 4 },
          ],
        },
      },
    });
    const as3 = await prisma.applicationStage.create({
      data: { applicationId: app.id, stageId: dStage3.id, status: "DINILAI", outcome: "LULUS" },
    });
    const sub3 = await prisma.submission.create({
      data: {
        applicationStageId: as3.id,
        repositoryUrl: "https://github.com/cacabilla/gudang-stage3",
        summary: "Integrasi UI dashboard stok dan unit test Vitest.",
        attemptNo: 1,
      },
    });
    await prisma.assessment.create({
      data: {
        submissionId: sub3.id,
        recruiterId: dian.id,
        finalScore: new Prisma.Decimal("90.0"),
        decision: "LULUS",
        reason: "Lulus seluruh 3 tahap seleksi.",
        scores: {
          create: [
            { criterionId: dS3Crit["Integrasi End-to-End"].id, score: 5 },
            { criterionId: dS3Crit["Cakupan Pengujian"].id, score: 4 },
          ],
        },
      },
    });
    await prisma.auditLog.createMany({
      data: [
        {
          applicationId: app.id,
          actorId: cacabilla.id,
          actorType: "SYSTEM",
          action: "APPLICATION_CREATED",
          beforeStatus: null,
          afterStatus: "BERJALAN",
          fromStageId: null,
          toStageId: dStage1.id,
          reason: "Kandidat melamar pada tantangan.",
        },
        {
          applicationId: app.id,
          actorId: dian.id,
          actorType: "SYSTEM",
          action: "STAGE_ADVANCED",
          beforeStatus: "BERJALAN",
          afterStatus: "BERJALAN",
          fromStageId: dStage1.id,
          toStageId: dStage2.id,
          reason: "Lulus tahap 1.",
        },
        {
          applicationId: app.id,
          actorId: dian.id,
          actorType: "SYSTEM",
          action: "STAGE_ADVANCED",
          beforeStatus: "BERJALAN",
          afterStatus: "BERJALAN",
          fromStageId: dStage2.id,
          toStageId: dStage3.id,
          reason: "Lulus tahap 2.",
        },
        {
          applicationId: app.id,
          actorId: dian.id,
          actorType: "SYSTEM",
          action: "APPLICATION_ACCEPTED",
          beforeStatus: "BERJALAN",
          afterStatus: "DITERIMA",
          fromStageId: dStage3.id,
          toStageId: null,
          reason: "Lulus seluruh 3 tahap seleksi.",
        },
      ],
    });
  }

  // 5b) raka@gmail.com -> BERJALAN di tahap 2 (BELUM_KIRIM)
  const existingRakaDian = await prisma.application.findUnique({
    where: {
      candidateId_challengeId: {
        candidateId: raka.id,
        challengeId: dianChallenge.id,
      },
    },
  });
  if (!existingRakaDian) {
    const app = await prisma.application.create({
      data: {
        candidateId: raka.id,
        challengeId: dianChallenge.id,
        activeStageId: dStage2.id,
        overallStatus: "BERJALAN",
      },
    });
    const as1 = await prisma.applicationStage.create({
      data: { applicationId: app.id, stageId: dStage1.id, status: "DINILAI", outcome: "LULUS" },
    });
    const sub1 = await prisma.submission.create({
      data: {
        applicationStageId: as1.id,
        repositoryUrl: "https://github.com/rakamahendra/gudang-stage1",
        summary: "Desain skema database inventaris.",
        attemptNo: 1,
      },
    });
    await prisma.assessment.create({
      data: {
        submissionId: sub1.id,
        recruiterId: dian.id,
        finalScore: new Prisma.Decimal("80.0"),
        decision: "LULUS",
        reason: "Lulus tahap 1.",
        scores: {
          create: [
            { criterionId: dS1Crit["Normalisasi Skema"].id, score: 4 },
            { criterionId: dS1Crit["Integritas Relasi"].id, score: 4 },
          ],
        },
      },
    });
    await prisma.applicationStage.createMany({
      data: [
        { applicationId: app.id, stageId: dStage2.id, status: "BELUM_KIRIM", outcome: null },
        { applicationId: app.id, stageId: dStage3.id, status: "BELUM_KIRIM", outcome: null },
      ],
    });
    await prisma.auditLog.createMany({
      data: [
        {
          applicationId: app.id,
          actorId: raka.id,
          actorType: "SYSTEM",
          action: "APPLICATION_CREATED",
          beforeStatus: null,
          afterStatus: "BERJALAN",
          fromStageId: null,
          toStageId: dStage1.id,
          reason: "Kandidat melamar pada tantangan.",
        },
        {
          applicationId: app.id,
          actorId: dian.id,
          actorType: "SYSTEM",
          action: "STAGE_ADVANCED",
          beforeStatus: "BERJALAN",
          afterStatus: "BERJALAN",
          fromStageId: dStage1.id,
          toStageId: dStage2.id,
          reason: "Lulus tahap 1.",
        },
      ],
    });
  }

  // 5c) caca@gmail.com -> BERJALAN di tahap 3 (MENUNGGU_PENILAIAN)
  const existingCacaDian = await prisma.application.findUnique({
    where: {
      candidateId_challengeId: {
        candidateId: caca.id,
        challengeId: dianChallenge.id,
      },
    },
  });
  if (!existingCacaDian) {
    const app = await prisma.application.create({
      data: {
        candidateId: caca.id,
        challengeId: dianChallenge.id,
        activeStageId: dStage3.id,
        overallStatus: "BERJALAN",
      },
    });
    const as1 = await prisma.applicationStage.create({
      data: { applicationId: app.id, stageId: dStage1.id, status: "DINILAI", outcome: "LULUS" },
    });
    const sub1 = await prisma.submission.create({
      data: {
        applicationStageId: as1.id,
        repositoryUrl: "https://github.com/cacapratama/gudang-stage1",
        summary: "ERD stok gudang.",
        attemptNo: 1,
      },
    });
    await prisma.assessment.create({
      data: {
        submissionId: sub1.id,
        recruiterId: dian.id,
        finalScore: new Prisma.Decimal("80.0"),
        decision: "LULUS",
        reason: "Lulus tahap 1.",
        scores: {
          create: [
            { criterionId: dS1Crit["Normalisasi Skema"].id, score: 4 },
            { criterionId: dS1Crit["Integritas Relasi"].id, score: 4 },
          ],
        },
      },
    });
    const as2 = await prisma.applicationStage.create({
      data: { applicationId: app.id, stageId: dStage2.id, status: "DINILAI", outcome: "LULUS" },
    });
    const sub2 = await prisma.submission.create({
      data: {
        applicationStageId: as2.id,
        repositoryUrl: "https://github.com/cacapratama/gudang-stage2",
        summary: "REST API inventaris dan mutasi stok.",
        attemptNo: 1,
      },
    });
    await prisma.assessment.create({
      data: {
        submissionId: sub2.id,
        recruiterId: dian.id,
        finalScore: new Prisma.Decimal("80.0"),
        decision: "LULUS",
        reason: "Lulus tahap 2.",
        scores: {
          create: [
            { criterionId: dS2Crit["Fungsionalitas API"].id, score: 4 },
            { criterionId: dS2Crit["Validasi & Error Handling"].id, score: 4 },
          ],
        },
      },
    });
    const as3 = await prisma.applicationStage.create({
      data: { applicationId: app.id, stageId: dStage3.id, status: "MENUNGGU_PENILAIAN", outcome: null },
    });
    await prisma.submission.create({
      data: {
        applicationStageId: as3.id,
        repositoryUrl: "https://github.com/cacapratama/gudang-stage3",
        summary: "Integrasi UI & pengujian tahap 3 menunggu review.",
        attemptNo: 1,
      },
    });
    await prisma.auditLog.createMany({
      data: [
        {
          applicationId: app.id,
          actorId: caca.id,
          actorType: "SYSTEM",
          action: "APPLICATION_CREATED",
          beforeStatus: null,
          afterStatus: "BERJALAN",
          fromStageId: null,
          toStageId: dStage1.id,
          reason: "Kandidat melamar pada tantangan.",
        },
        {
          applicationId: app.id,
          actorId: dian.id,
          actorType: "SYSTEM",
          action: "STAGE_ADVANCED",
          beforeStatus: "BERJALAN",
          afterStatus: "BERJALAN",
          fromStageId: dStage1.id,
          toStageId: dStage2.id,
          reason: "Lulus tahap 1.",
        },
        {
          applicationId: app.id,
          actorId: dian.id,
          actorType: "SYSTEM",
          action: "STAGE_ADVANCED",
          beforeStatus: "BERJALAN",
          afterStatus: "BERJALAN",
          fromStageId: dStage2.id,
          toStageId: dStage3.id,
          reason: "Lulus tahap 2.",
        },
      ],
    });
  }

  // 5d) nadia@gmail.com -> GUGUR di tahap 2
  const existingNadiaDian = await prisma.application.findUnique({
    where: {
      candidateId_challengeId: {
        candidateId: nadia.id,
        challengeId: dianChallenge.id,
      },
    },
  });
  if (!existingNadiaDian) {
    const app = await prisma.application.create({
      data: {
        candidateId: nadia.id,
        challengeId: dianChallenge.id,
        activeStageId: dStage2.id,
        overallStatus: "GUGUR",
      },
    });
    const as1 = await prisma.applicationStage.create({
      data: { applicationId: app.id, stageId: dStage1.id, status: "DINILAI", outcome: "LULUS" },
    });
    const sub1 = await prisma.submission.create({
      data: {
        applicationStageId: as1.id,
        repositoryUrl: "https://github.com/nadiaputri/gudang-stage1",
        summary: "Skema database stok gudang.",
        attemptNo: 1,
      },
    });
    await prisma.assessment.create({
      data: {
        submissionId: sub1.id,
        recruiterId: dian.id,
        finalScore: new Prisma.Decimal("80.0"),
        decision: "LULUS",
        reason: "Lulus tahap 1.",
        scores: {
          create: [
            { criterionId: dS1Crit["Normalisasi Skema"].id, score: 4 },
            { criterionId: dS1Crit["Integritas Relasi"].id, score: 4 },
          ],
        },
      },
    });
    const as2 = await prisma.applicationStage.create({
      data: { applicationId: app.id, stageId: dStage2.id, status: "DINILAI", outcome: "GUGUR" },
    });
    const sub2 = await prisma.submission.create({
      data: {
        applicationStageId: as2.id,
        repositoryUrl: "https://github.com/nadiaputri/gudang-stage2",
        summary: "Implementasi API tanpa validasi stok negatif.",
        attemptNo: 1,
      },
    });
    await prisma.assessment.create({
      data: {
        submissionId: sub2.id,
        recruiterId: dian.id,
        finalScore: new Prisma.Decimal("64.0"),
        decision: "GUGUR",
        reason: "Threshold dan minimum score Validasi & Error Handling belum terpenuhi.",
        scores: {
          create: [
            { criterionId: dS2Crit["Fungsionalitas API"].id, score: 4 },
            { criterionId: dS2Crit["Validasi & Error Handling"].id, score: 2 },
          ],
        },
      },
    });
    await prisma.applicationStage.create({
      data: { applicationId: app.id, stageId: dStage3.id, status: "BELUM_KIRIM", outcome: null },
    });
    await prisma.auditLog.createMany({
      data: [
        {
          applicationId: app.id,
          actorId: nadia.id,
          actorType: "SYSTEM",
          action: "APPLICATION_CREATED",
          beforeStatus: null,
          afterStatus: "BERJALAN",
          fromStageId: null,
          toStageId: dStage1.id,
          reason: "Kandidat melamar pada tantangan.",
        },
        {
          applicationId: app.id,
          actorId: dian.id,
          actorType: "SYSTEM",
          action: "STAGE_ADVANCED",
          beforeStatus: "BERJALAN",
          afterStatus: "BERJALAN",
          fromStageId: dStage1.id,
          toStageId: dStage2.id,
          reason: "Lulus tahap 1.",
        },
        {
          applicationId: app.id,
          actorId: dian.id,
          actorType: "SYSTEM",
          action: "APPLICATION_FAILED",
          beforeStatus: "BERJALAN",
          afterStatus: "GUGUR",
          fromStageId: dStage2.id,
          toStageId: dStage2.id,
          reason: "Threshold dan minimum score Validasi & Error Handling belum terpenuhi.",
        },
      ],
    });
  }

  // 5e) sinta@gmail.com -> BERJALAN di tahap 2 (MENUNGGU_PENILAIAN)
  const existingSintaDian = await prisma.application.findUnique({
    where: {
      candidateId_challengeId: {
        candidateId: sinta.id,
        challengeId: dianChallenge.id,
      },
    },
  });
  if (!existingSintaDian) {
    const app = await prisma.application.create({
      data: {
        candidateId: sinta.id,
        challengeId: dianChallenge.id,
        activeStageId: dStage2.id,
        overallStatus: "BERJALAN",
      },
    });
    const as1 = await prisma.applicationStage.create({
      data: { applicationId: app.id, stageId: dStage1.id, status: "DINILAI", outcome: "LULUS" },
    });
    const sub1 = await prisma.submission.create({
      data: {
        applicationStageId: as1.id,
        repositoryUrl: "https://github.com/sintamaharani/gudang-stage1",
        summary: "ERD lengkap dengan index relasi gudang.",
        attemptNo: 1,
      },
    });
    await prisma.assessment.create({
      data: {
        submissionId: sub1.id,
        recruiterId: dian.id,
        finalScore: new Prisma.Decimal("90.0"),
        decision: "LULUS",
        reason: "Lulus tahap 1.",
        scores: {
          create: [
            { criterionId: dS1Crit["Normalisasi Skema"].id, score: 5 },
            { criterionId: dS1Crit["Integritas Relasi"].id, score: 4 },
          ],
        },
      },
    });
    const as2 = await prisma.applicationStage.create({
      data: { applicationId: app.id, stageId: dStage2.id, status: "MENUNGGU_PENILAIAN", outcome: null },
    });
    await prisma.submission.create({
      data: {
        applicationStageId: as2.id,
        repositoryUrl: "https://github.com/sintamaharani/gudang-stage2",
        summary: "REST API mutasi stok siap dinilai recruiter.",
        attemptNo: 1,
      },
    });
    await prisma.applicationStage.create({
      data: { applicationId: app.id, stageId: dStage3.id, status: "BELUM_KIRIM", outcome: null },
    });
    await prisma.auditLog.createMany({
      data: [
        {
          applicationId: app.id,
          actorId: sinta.id,
          actorType: "SYSTEM",
          action: "APPLICATION_CREATED",
          beforeStatus: null,
          afterStatus: "BERJALAN",
          fromStageId: null,
          toStageId: dStage1.id,
          reason: "Kandidat melamar pada tantangan.",
        },
        {
          applicationId: app.id,
          actorId: dian.id,
          actorType: "SYSTEM",
          action: "STAGE_ADVANCED",
          beforeStatus: "BERJALAN",
          afterStatus: "BERJALAN",
          fromStageId: dStage1.id,
          toStageId: dStage2.id,
          reason: "Lulus tahap 1.",
        },
      ],
    });
  }

  // Sync legacy placeholder repo URLs on already-seeded demo submissions so AI Summary demo hits valid public READMEs
  await prisma.submission.updateMany({
    where: { repositoryUrl: "https://github.com/nadiaputri/proofhire-stage2" },
    data: { repositoryUrl: "https://github.com/honojs/hono" },
  });
  await prisma.submission.updateMany({
    where: { repositoryUrl: "https://github.com/cacabilla/api-gateway-stage2-v2" },
    data: { repositoryUrl: "https://github.com/prisma/prisma-examples" },
  });

  console.log("Seed completed:", {
    recruiters: [dimas.email, dian.email, uta.email],
    candidates: [caca.email, raka.email, nadia.email, sinta.email, cacabilla.email],
    challenges: [multiChallenge.title, utaChallenge.title, dianChallenge.title],
  });
}

main()
  .catch((err) => {
    console.error("Seed failed:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
