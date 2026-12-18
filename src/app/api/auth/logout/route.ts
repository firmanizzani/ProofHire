import { clearAuthCookie } from "@/lib/auth";
import { apiSuccess } from "@/lib/response";

export async function POST() {
  const res = apiSuccess(null, "Logout berhasil.", 200);
  clearAuthCookie(res);
  return res;
}
