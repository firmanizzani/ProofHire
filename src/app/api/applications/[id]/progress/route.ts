import { apiSuccess, handleRouteError } from "@/lib/response";
import { getApplicationProgress } from "@/services/application/application.service";
import { requireAuthUser } from "@/services/auth/session";
import { applicationIdParamsSchema } from "@/validations/application";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireAuthUser("CANDIDATE");
    const { id } = applicationIdParamsSchema.parse(await params);
    const data = await getApplicationProgress(user, id);

    return apiSuccess(data, "Progress lamaran berhasil diambil.", 200);
  } catch (error) {
    return handleRouteError(error);
  }
}
