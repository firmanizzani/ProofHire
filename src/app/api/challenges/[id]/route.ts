import { apiSuccess, handleRouteError } from "@/lib/response";
import { requireAuthUser } from "@/services/auth/session";
import { challengeService } from "@/services/challenge/challenge.service";
import { updateChallengeSchema } from "@/validations/challenge";
import { uuidSchema } from "@/validations/common";

export async function GET(
  _req: Request,
  ctx: { params: Promise<{ id: string }> },
) {
  try {
    const user = await requireAuthUser();
    const id = uuidSchema.parse((await ctx.params).id);
    return apiSuccess(
      await challengeService.detail(id, user),
      "Detail tantangan berhasil diambil.",
      200,
    );
  } catch (e) {
    return handleRouteError(e);
  }
}

export async function PATCH(
  req: Request,
  ctx: { params: Promise<{ id: string }> },
) {
  try {
    const recruiter = await requireAuthUser("RECRUITER");
    const id = uuidSchema.parse((await ctx.params).id);
    const input = updateChallengeSchema.parse(await req.json());
    return apiSuccess(
      await challengeService.update(recruiter.id, id, input),
      "Tantangan berhasil diperbarui.",
      200,
    );
  } catch (e) {
    return handleRouteError(e);
  }
}
