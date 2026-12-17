import { apiSuccess, isApiResponse, requireSession } from "@/lib/api";
import { getDashboardData } from "@/lib/queries";

export async function GET() {
  const session = await requireSession(["BPS"]);
  if (isApiResponse(session)) return session;
  return apiSuccess(await getDashboardData());
}
