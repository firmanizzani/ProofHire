import { apiSuccess, handleRouteError } from "@/lib/response";
import { authService } from "@/services/auth/auth.service";
import { requireAuthUser } from "@/services/auth/session";

export async function GET() {
  try {
    const authUser = await requireAuthUser();
    return apiSuccess(
      await authService.getProfile(authUser.id),
      "Profil berhasil diambil.",
      200,
    );
  } catch (e) {
    return handleRouteError(e);
  }
}
