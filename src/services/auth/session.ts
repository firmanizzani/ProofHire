import "server-only";
import { cookies } from "next/headers";
import { AUTH_COOKIE_NAME, verifyAuthToken } from "@/lib/auth";
import { AppError, AuthUser, UserRole } from "@/types/api";

export { AUTH_COOKIE_NAME };

export async function requireAuthUser(
  expectedRole?: UserRole
): Promise<AuthUser> {
  const token = (await cookies()).get(AUTH_COOKIE_NAME)?.value;
  if (!token) {
    throw new AppError("UNAUTHORIZED", "Autentikasi diperlukan.", 401);
  }

  const user = verifyAuthToken(token);
  if (expectedRole && user.role !== expectedRole) {
    throw new AppError(
      "FORBIDDEN",
      "Anda tidak memiliki izin untuk mengakses fitur ini.",
      403
    );
  }

  return user;
}
