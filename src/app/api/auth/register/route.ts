import { setAuthCookie } from "@/lib/auth";
import { apiSuccess, handleRouteError } from "@/lib/response";
import { authService } from "@/services/auth/auth.service";
import { registerSchema } from "@/validations/auth";

export async function POST(req: Request) {
  try {
    const { user, token } = await authService.register(
      registerSchema.parse(await req.json()),
    );
    const res = apiSuccess(user, "Registrasi berhasil.", 201);
    setAuthCookie(res, token);
    return res;
  } catch (e) {
    return handleRouteError(e);
  }
}
