import { apiSuccess, handleRouteError } from "@/lib/response";
import { requireAuthUser } from "@/services/auth/session";
import { challengeService } from "@/services/challenge/challenge.service";
import { createChallengeSchema } from "@/validations/challenge";

export async function GET() {
  try {
    const user = await requireAuthUser();
    return apiSuccess(
      await challengeService.list(user),
      "Daftar tantangan berhasil diambil.",
      200,
    );
  } catch (e) {
    return handleRouteError(e);
  }
}

export async function POST(req: Request) {
  try {
    const recruiter = await requireAuthUser("RECRUITER");
    const input = createChallengeSchema.parse(await req.json());
    return apiSuccess(
      await challengeService.create(recruiter.id, input),
      "Tantangan berhasil dibuat.",
      201,
    );
  } catch (e) {
    return handleRouteError(e);
  }
}
