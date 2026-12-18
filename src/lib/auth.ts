import "server-only";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import { NextResponse } from "next/server";
import { AppError, AuthUser } from "@/types/api";

export const AUTH_COOKIE_NAME = "proofhire_token";
const TOKEN_TTL_SECONDS = 86400; // 24 jam (A-04 & API 2)

function jwtSecret(): string {
  const secret = process.env.JWT_SECRET;
  if (!secret)
    throw new AppError("INTERNAL_SERVER_ERROR", "JWT_SECRET belum diset.", 500);
  return secret;
}

export const hashPassword = (password: string) => bcrypt.hash(password, 10);
export const verifyPassword = (password: string, hash: string) =>
  bcrypt.compare(password, hash);

export function signAuthToken(user: AuthUser): string {
  return jwt.sign(
    { sub: user.id, email: user.email, role: user.role },
    jwtSecret(),
    {
      expiresIn: TOKEN_TTL_SECONDS,
    },
  );
}

export function verifyAuthToken(token: string): AuthUser {
  try {
    const decoded = jwt.verify(token, jwtSecret());
    if (!decoded || typeof decoded === "string") throw new Error();
    const { sub, email, role } = decoded as Record<string, unknown>;
    if (
      typeof sub !== "string" ||
      !sub ||
      typeof email !== "string" ||
      (role !== "CANDIDATE" && role !== "RECRUITER")
    ) {
      throw new Error();
    }
    return { id: sub, email, role };
  } catch {
    throw new AppError(
      "UNAUTHORIZED",
      "Token tidak valid atau kedaluwarsa.",
      401,
    );
  }
}

export function setAuthCookie(res: NextResponse, token: string): void {
  res.cookies.set(AUTH_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: TOKEN_TTL_SECONDS,
  });
}

export function clearAuthCookie(res: NextResponse): void {
  res.cookies.set(AUTH_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });
}
