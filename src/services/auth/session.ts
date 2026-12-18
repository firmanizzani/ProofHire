import "server-only";
import { cookies } from "next/headers";
<<<<<<< HEAD
import jwt from "jsonwebtoken";
import { AppError, AuthUser, UserRole } from "@/types/api";

export const AUTH_COOKIE_NAME = "proofhire_token";

interface JwtPayloadShape {
  sub?: unknown;
  id?: unknown;
  userId?: unknown;
  email?: unknown;
  role?: unknown;
}

function isUserRole(value: unknown): value is UserRole {
  return value === "CANDIDATE" || value === "RECRUITER";
}

/**
 * Reads and verifies the ProofHire JWT from the HttpOnly cookie.
 * Temporary bridge for Backend 2 routes until Backend 1 merges `src/lib/auth.ts`.
 */
export async function requireAuthUser(
  expectedRole?: UserRole
): Promise<AuthUser> {
  const cookieStore = await cookies();
  const token = cookieStore.get(AUTH_COOKIE_NAME)?.value;

  if (!token) {
    throw new AppError("UNAUTHORIZED", "Autentikasi diperlukan.", 401);
  }

  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new AppError(
      "INTERNAL_SERVER_ERROR",
      "Konfigurasi JWT_SECRET belum tersedia.",
      500
    );
  }

  let decoded: JwtPayloadShape;
  try {
    const verified = jwt.verify(token, secret);
    if (!verified || typeof verified === "string") {
      throw new Error("Invalid token payload");
    }
    decoded = verified as JwtPayloadShape;
  } catch {
    throw new AppError("UNAUTHORIZED", "Token tidak valid atau kedaluwarsa.", 401);
  }

  const userId = decoded.sub ?? decoded.userId ?? decoded.id;
  if (
    typeof userId !== "string" ||
    userId.length === 0 ||
    typeof decoded.email !== "string" ||
    !isUserRole(decoded.role)
  ) {
    throw new AppError("UNAUTHORIZED", "Payload token tidak valid.", 401);
  }

  if (expectedRole && decoded.role !== expectedRole) {
    throw new AppError(
      "FORBIDDEN",
      "Anda tidak memiliki izin untuk mengakses fitur ini.",
      403
    );
  }

  return {
    id: userId,
    email: decoded.email,
    role: decoded.role,
  };
=======
import { AUTH_COOKIE_NAME, verifyAuthToken } from "@/lib/auth";
import { AppError, AuthUser, UserRole } from "@/types/api";

export { AUTH_COOKIE_NAME };

export async function requireAuthUser(
  expectedRole?: UserRole,
): Promise<AuthUser> {
  const token = (await cookies()).get(AUTH_COOKIE_NAME)?.value;
  if (!token)
    throw new AppError("UNAUTHORIZED", "Autentikasi diperlukan.", 401);

  const user = verifyAuthToken(token);
  if (expectedRole && user.role !== expectedRole) {
    throw new AppError(
      "FORBIDDEN",
      "Anda tidak memiliki izin untuk mengakses fitur ini.",
      403,
    );
  }
  return user;
>>>>>>> b2dadad4754110b3afd59cd0b981c2ee3da4994c
}
