import { apiSuccess, handleRouteError } from "@/lib/response";
import { getApplicationAuditLogs } from "@/services/audit.service";
import { requireAuthUser } from "@/services/auth/session";
import { applicationIdParamsSchema } from "@/validations/application";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireAuthUser("RECRUITER");
    const { id } = applicationIdParamsSchema.parse(await params);
    const data = await getApplicationAuditLogs(user, id);

    return apiSuccess(data, "Audit log lamaran berhasil diambil.", 200);
  } catch (error) {
    return handleRouteError(error);
  }
}
