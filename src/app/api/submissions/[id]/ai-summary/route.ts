import { NextResponse } from "next/server";
import { apiSuccess, handleRouteError } from "@/lib/response";
import {
  generateAiSummary,
  getAiSummary,
} from "@/services/ai-summary/ai-summary.service";
import { requireAuthUser } from "@/services/auth/session";
import {
  aiSummaryParamsSchema,
  generateAiSummaryBodySchema,
} from "@/validations/ai-summary";

// Batas terburuk: README 5 detik + Gemini 2 x 8 detik + query database.
export const maxDuration = 30;

const UNAVAILABLE_MESSAGE = "Ringkasan AI tidak tersedia.";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireAuthUser("RECRUITER");
    const { id } = aiSummaryParamsSchema.parse(await params);
    const data = await getAiSummary(user, id);

    return apiSuccess(data, "Ringkasan AI berhasil diambil.", 200);
  } catch (error) {
    return handleRouteError(error);
  }
}

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireAuthUser("RECRUITER");
    const { id } = aiSummaryParamsSchema.parse(await params);
    // Body opsional; tanpa body dianggap { regenerate: false }.
    const rawBody = await request.text();
    const { regenerate } = generateAiSummaryBodySchema.parse(
      rawBody ? JSON.parse(rawBody) : {}
    );
    const data = await generateAiSummary(user, id, regenerate);

    if (data.status === "UNAVAILABLE") {
      return NextResponse.json(
        {
          success: false,
          message: UNAVAILABLE_MESSAGE,
          error: { code: "AI_UNAVAILABLE", message: UNAVAILABLE_MESSAGE },
          data,
        },
        { status: 503 }
      );
    }
    return apiSuccess(data, "Ringkasan AI tersedia.", 200);
  } catch (error) {
    return handleRouteError(error);
  }
}
