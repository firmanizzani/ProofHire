import { apiSuccess, handleRouteError } from "@/lib/response";
import { applyToChallenge } from "@/services/application/application.service";
import { requireAuthUser } from "@/services/auth/session";
import { applyChallengeParamsSchema } from "@/validations/application";

export async function POST(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireAuthUser("CANDIDATE");
    const { id } = applyChallengeParamsSchema.parse(await params);
    const data = await applyToChallenge(user, id);

    return apiSuccess(data, "Lamar berhasil.", 201);
  } catch (error) {
    return handleRouteError(error);
  }
}
