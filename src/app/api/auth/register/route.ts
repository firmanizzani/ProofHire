import { apiSuccess, handleRouteError } from "@/lib/response";
import { authService } from "@/services/auth/auth.service";
import { registerSchema } from "@/validations/auth";

export async function POST(req: Request) {
  try {
    const user = await authService.register(
      registerSchema.parse(await req.json()),
    );
    return apiSuccess(user, "Registrasi berhasil.", 201);
  } catch (e) {
    return handleRouteError(e);
  }
}
