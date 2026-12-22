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
        repositoryUrl: "https://github.com/nadiaputri/proofhire-stage2",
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

  // Ensure Dian & Sinta are referenced cleanly for lint
  console.log("Seed completed:", {
    recruiters: [dimas.email, dian.email],
    candidates: [caca.email, raka.email, nadia.email, sinta.email],
    multiStageChallenge: multiChallenge.title,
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
