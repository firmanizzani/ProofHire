import { apiSuccess, handleRouteError } from "@/lib/response";
import { requireAuthUser } from "@/services/auth/session";
import { getSubmissionDetail } from "@/services/submission/submission.service";
import { uuidSchema } from "@/validations/common";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireAuthUser("RECRUITER");
    const { id } = await params;
    const submissionId = uuidSchema.parse(id);

    const data = await getSubmissionDetail(user, submissionId);
    return apiSuccess(data, "Detail kiriman karya berhasil diambil.", 200);
  } catch (error) {
    return handleRouteError(error);
  }
}
