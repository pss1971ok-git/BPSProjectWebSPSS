import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { createSessionToken, sessionCookieOptions, verifyPassword } from "@/lib/auth";

const loginSchema = z.object({
  email: z.string().trim().email().max(191),
  password: z.string().min(8).max(128),
});

const attempts = new Map<string, { count: number; resetAt: number }>();
const WINDOW_MS = 15 * 60 * 1000;
const MAX_ATTEMPTS = 10;

function getClientKey(request: NextRequest) {
  return request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
}

function isRateLimited(key: string) {
  const now = Date.now();
  const current = attempts.get(key);
  if (!current || current.resetAt <= now) {
    attempts.set(key, { count: 1, resetAt: now + WINDOW_MS });
    return false;
  }
  current.count += 1;
  return current.count > MAX_ATTEMPTS;
}

export async function POST(request: NextRequest) {
  const key = getClientKey(request);
  if (isRateLimited(key)) {
    return NextResponse.json({ message: "Terlalu banyak percobaan. Silakan coba lagi nanti." }, { status: 429 });
  }

  const parsed = loginSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ message: "Email dan kata sandi tidak valid." }, { status: 400 });
  }

  const user = await prisma.user.findUnique({ where: { email: parsed.data.email.toLowerCase() } });
  const validPassword = user ? await verifyPassword(parsed.data.password, user.passwordHash) : false;
  if (!user || !validPassword || user.status !== "ACTIVE") {
    return NextResponse.json({ message: "Email atau kata sandi tidak sesuai." }, { status: 401 });
  }

  const token = await createSessionToken({ sub: user.id, email: user.email, name: user.name, role: user.role });
  const response = NextResponse.json({ role: user.role, name: user.name });
  response.cookies.set(SESSION_COOKIE_NAME, token, sessionCookieOptions());
  return response;
}

const SESSION_COOKIE_NAME = process.env.SESSION_COOKIE_NAME ?? "sipss_session";
