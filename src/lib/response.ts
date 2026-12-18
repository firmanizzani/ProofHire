import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { AppError } from "@/types/api";
import { ZodError } from "zod";
import { AppError } from "@/types/api";

export function apiSuccess<T>(data: T, message: string, status = 200) {
  return NextResponse.json(
    {
      success: true,
      message,
      data,
    },
    { status }
  );
}

export function apiError(
  code: string,
  message: string,
  status = 400,
  details?: unknown
) {
  return NextResponse.json(
    {
      success: false,
      error: {
        code,
        message,
        ...(details !== undefined ? { details } : {}),
      },
    },
    { status }
  );
}

export function handleRouteError(error: unknown) {
  if (error instanceof AppError) {
    return apiError(error.code, error.message, error.status, error.details);
  }

  if (error instanceof ZodError) {
    return apiError("VALIDATION_ERROR", "Data tidak valid.", 400, error.issues);
  }

  if (error instanceof SyntaxError) {
    return apiError("VALIDATION_ERROR", "Format JSON tidak valid.", 400);
  }

  console.error("[API Error]", error);
  return apiError(
    "INTERNAL_SERVER_ERROR",
    "Terjadi kesalahan pada server.",
    500
  );
}

export function jsonSuccess<T>(
  data: T,
  status = 200,
  message = "Operasi berhasil."
) {
  return apiSuccess(data, message, status);
}

export function jsonError(
  message: string,
  status = 400,
  code = "VALIDATION_ERROR",
  details?: unknown
) {
  return apiError(code, message, status, details);
}
