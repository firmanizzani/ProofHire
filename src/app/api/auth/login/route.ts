import { setAuthCookie } from "@/lib/auth";
import { apiSuccess, handleRouteError } from "@/lib/response";
import { authService } from "@/services/auth/auth.service";
import { loginSchema } from "@/validations/auth";

export async function POST(req: Request) {
  try {
    const { user, token } = await authService.login(loginSchema.parse(await req.json()));
    const res = apiSuccess(user, "Login berhasil.", 200);
    setAuthCookie(res, token);
    return res;
  } catch (e) {
    return handleRouteError(e);
  }
}