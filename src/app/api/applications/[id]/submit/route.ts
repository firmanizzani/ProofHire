import { apiSuccess, handleRouteError } from "@/lib/response";
import { requireAuthUser } from "@/services/auth/session";
import { submitWork } from "@/services/submission/submission.service";
import {
  submitSubmissionBodySchema,
  submitSubmissionParamsSchema,
} from "@/validations/submission";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireAuthUser("CANDIDATE");
    const { id } = submitSubmissionParamsSchema.parse(await params);
    const body = submitSubmissionBodySchema.parse(await request.json());
    const data = await submitWork(user, id, body);

    return apiSuccess(data, "Kirim karya berhasil.", 201);
  } catch (error) {
    return handleRouteError(error);
  }
}
