import { NextResponse } from "next/server";
import { getSession, type AuthRole, type SessionClaims } from "@/lib/auth";

export function apiError(message: string, status = 400) {
  return NextResponse.json({ message }, { status });
}

export function apiSuccess<T>(data: T, status = 200) {
  return NextResponse.json(data, { status });
}

export async function requireSession(roles?: AuthRole[]): Promise<SessionClaims | NextResponse> {
  const session = await getSession();
  if (!session) return apiError("Sesi tidak ditemukan.", 401);
  if (roles && !roles.includes(session.role)) return apiError("Anda tidak memiliki akses.", 403);
  return session;
}

export function isApiResponse(value: SessionClaims | NextResponse): value is NextResponse {
  return value instanceof NextResponse;
}

export function parseId(value: string | null | undefined) {
  const id = value?.trim();
  return id || null;
}
