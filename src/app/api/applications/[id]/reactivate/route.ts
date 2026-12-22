import { apiSuccess, handleRouteError } from "@/lib/response";
import { reactivateApplication } from "@/services/application/application.service";
import { requireAuthUser } from "@/services/auth/session";
import {
  reactivateApplicationBodySchema,
  reactivateApplicationParamsSchema,
} from "@/validations/reactivation";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireAuthUser("RECRUITER");
    const { id } = reactivateApplicationParamsSchema.parse(await params);
    const body = reactivateApplicationBodySchema.parse(await request.json());
    const data = await reactivateApplication(user, id, body);

    return apiSuccess(data, "Lamaran berhasil direaktivasi.", 200);
  } catch (error) {
    return handleRouteError(error);
  }
}
