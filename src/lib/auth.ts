import bcrypt from "bcryptjs";
import { jwtVerify, SignJWT, type JWTPayload } from "jose";
import { cookies } from "next/headers";

export const SESSION_COOKIE_NAME = process.env.SESSION_COOKIE_NAME ?? "sipss_session";
const SESSION_DURATION_SECONDS = 60 * 60 * 8;

export type AuthRole = "BPS" | "DISKOMINFO" | "BAPPERIDA" | "LOKUS_PRIORITAS";

export const roleDashboard: Record<AuthRole, string> = {
  BPS: "/bps",
  DISKOMINFO: "/diskominfo",
  BAPPERIDA: "/bapperida",
  LOKUS_PRIORITAS: "/lokus",
};

export type SessionClaims = JWTPayload & {
  sub: string;
  email: string;
  name: string;
  role: AuthRole;
};

function getJwtSecret() {
  const secret = process.env.JWT_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error("JWT_SECRET must contain at least 32 characters.");
  }
  return new TextEncoder().encode(secret);
}

export async function verifyPassword(password: string, passwordHash: string) {
  return bcrypt.compare(password, passwordHash);
}

export async function createSessionToken(claims: Omit<SessionClaims, "iat" | "exp">) {
  return new SignJWT(claims)
    .setProtectedHeader({ alg: "HS256", typ: "JWT" })
    .setIssuedAt()
    .setExpirationTime(`${SESSION_DURATION_SECONDS}s`)
    .sign(getJwtSecret());
}

export async function verifySessionToken(token: string): Promise<SessionClaims | null> {
  try {
    const { payload } = await jwtVerify(token, getJwtSecret(), { algorithms: ["HS256"] });
    if (typeof payload.sub !== "string" || typeof payload.email !== "string" || typeof payload.name !== "string" || !isAuthRole(payload.role)) {
      return null;
    }
    return payload as SessionClaims;
  } catch {
    return null;
  }
}

export async function getSession() {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  return token ? verifySessionToken(token) : null;
}

export function sessionCookieOptions() {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict" as const,
    path: "/",
    maxAge: SESSION_DURATION_SECONDS,
  };
}

function isAuthRole(value: unknown): value is AuthRole {
  return value === "BPS" || value === "DISKOMINFO" || value === "BAPPERIDA" || value === "LOKUS_PRIORITAS";
}
