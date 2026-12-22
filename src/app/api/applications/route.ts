import { apiSuccess, handleRouteError } from "@/lib/response";
import { listCandidateApplications } from "@/services/application/application.service";
import { requireAuthUser } from "@/services/auth/session";

export async function GET() {
  try {
    const user = await requireAuthUser("CANDIDATE");
    const data = await listCandidateApplications(user);

    return apiSuccess(data, "Daftar lamaran berhasil diambil.", 200);
  } catch (error) {
    return handleRouteError(error);
  }
}
