import "server-only";
import {
  findApplicationOwnerForAudit,
  findAuditLogsByApplicationId,
} from "@/repositories/audit.repository";
import { AppError, AuditLogItem, AuthUser } from "@/types/api";

export async function getApplicationAuditLogs(
  user: AuthUser,
  applicationId: string
): Promise<AuditLogItem[]> {
  if (user.role !== "RECRUITER") {
    throw new AppError(
      "FORBIDDEN",
      "Hanya recruiter yang dapat melihat audit log.",
      403
    );
  }

  const application = await findApplicationOwnerForAudit(applicationId);
  if (!application) {
    throw new AppError(
      "APPLICATION_NOT_FOUND",
      "Lamaran tidak ditemukan.",
      404
    );
  }

  if (application.challenge.recruiterId !== user.id) {
    throw new AppError(
      "FORBIDDEN",
      "Anda tidak memiliki akses ke audit log lamaran ini.",
      403
    );
  }

  const logs = await findAuditLogsByApplicationId(applicationId);
  return logs.map((log) => ({
    id: log.id,
    applicationId: log.applicationId,
    actorId: log.actorId,
    actorType: log.actorType,
    action: log.action,
    beforeStatus: log.beforeStatus,
    afterStatus: log.afterStatus,
    fromStageId: log.fromStageId,
    toStageId: log.toStageId,
    reason: log.reason,
    createdAt: log.createdAt.toISOString(),
  }));
}
