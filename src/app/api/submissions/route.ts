import { NextRequest } from "next/server";
import { apiSuccess, isApiResponse, requireSession } from "@/lib/api";
import { getSubmissionExplorer } from "@/lib/queries";

export async function GET(request: NextRequest) {
  const session = await requireSession(["BPS"]);
  if (isApiResponse(session)) return session;
  const submissions = await getSubmissionExplorer();
  const status = request.nextUrl.searchParams.get("status");
  return apiSuccess({ submissions: status ? submissions.filter((submission) => submission.status === status) : submissions });
}
