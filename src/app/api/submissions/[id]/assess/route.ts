import { apiSuccess, handleRouteError } from "@/lib/response";
import { assessSubmission } from "@/services/assessment/assessment.service";
import { requireAuthUser } from "@/services/auth/session";
import {
  assessSubmissionBodySchema,
  assessSubmissionParamsSchema,
} from "@/validations/assessment";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireAuthUser("RECRUITER");
    const { id } = assessSubmissionParamsSchema.parse(await params);
    const body = assessSubmissionBodySchema.parse(await request.json());
    const data = await assessSubmission(user, id, body);

    return apiSuccess(data, "Nilai karya berhasil.", 201);
  } catch (error) {
    return handleRouteError(error);
  }
}
