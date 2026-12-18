import { apiSuccess, handleRouteError } from "@/lib/response";
import { requireAuthUser } from "@/services/auth/session";
import { challengeService } from "@/services/challenge/challenge.service";
import { uuidSchema } from "@/validations/challenge";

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
