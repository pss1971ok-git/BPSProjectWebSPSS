import { NextRequest } from "next/server";
import { apiError, apiSuccess, isApiResponse, requireSession } from "@/lib/api";
import { getScheduleById, getSchedules } from "@/lib/queries";

export async function GET(request: NextRequest) {
  const session = await requireSession(["DISKOMINFO", "BAPPERIDA", "LOKUS_PRIORITAS"]);
  if (isApiResponse(session)) return session;
  const id = request.nextUrl.searchParams.get("id");
  if (id) {
    const schedule = await getScheduleById(id, session.role);
    return schedule ? apiSuccess({ schedule }) : apiError("Jadwal tidak ditemukan.", 404);
  }
  return apiSuccess({ schedules: await getSchedules({ role: session.role, year: Number(request.nextUrl.searchParams.get("year") ?? 2027) }) });
}
