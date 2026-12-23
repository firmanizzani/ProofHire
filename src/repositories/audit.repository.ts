import "server-only";
import {
  AuditAction,
  AuditActorType,
  ApplicationStatus,
  Prisma,
} from "@prisma/client";
import { prisma } from "@/lib/prisma";

export interface CreateAuditLogInput {
  applicationId: string;
  actorId: string | null;
  actorType: AuditActorType;
  action: AuditAction;
  beforeStatus: ApplicationStatus | null;
  afterStatus: ApplicationStatus;
  fromStageId: string | null;
  toStageId: string | null;
  reason: string;
}

export async function createAuditLog(
  tx: Prisma.TransactionClient,
  input: CreateAuditLogInput
) {
  return tx.auditLog.create({
    data: input,
  });
}

export async function findApplicationOwnerForAudit(applicationId: string) {
  return prisma.application.findUnique({
    where: { id: applicationId },
    select: {
      id: true,
      challenge: {
        select: {
          recruiterId: true,
        },
      },
    },
  });
}

export async function findAuditLogsByApplicationId(applicationId: string) {
  return prisma.auditLog.findMany({
    where: { applicationId },
    orderBy: { createdAt: "asc" },
    select: {
      id: true,
      applicationId: true,
      actorId: true,
      actorType: true,
      action: true,
      beforeStatus: true,
      afterStatus: true,
      fromStageId: true,
      toStageId: true,
      reason: true,
      createdAt: true,
    },
  });
}
