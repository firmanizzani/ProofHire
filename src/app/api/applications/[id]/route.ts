import { apiSuccess, handleRouteError } from "@/lib/response";
import { getApplicationDetail } from "@/services/application/application.service";
import { requireAuthUser } from "@/services/auth/session";
import { applicationIdParamsSchema } from "@/validations/application";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireAuthUser();
    const { id } = applicationIdParamsSchema.parse(await params);
    const data = await getApplicationDetail(user, id);

    return apiSuccess(data, "Detail lamaran berhasil diambil.", 200);
  } catch (error) {
    return handleRouteError(error);
  }
}
