import { apiSuccess, handleRouteError } from "@/lib/response";
import { requireAuthUser } from "@/services/auth/session";
import { listChallengeSubmissions } from "@/services/submission/submission.service";
import { uuidSchema } from "@/validations/common";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireAuthUser("RECRUITER");
    const { id } = await params;
    const challengeId = uuidSchema.parse(id);

    const rawStageId = new URL(request.url).searchParams.get("stageId");
    const stageId = rawStageId ? uuidSchema.parse(rawStageId) : undefined;

    const data = await listChallengeSubmissions(user, challengeId, stageId);
    return apiSuccess(
      data,
      "Daftar kiriman karya tantangan berhasil diambil.",
      200
    );
  } catch (error) {
    return handleRouteError(error);
  }
}
