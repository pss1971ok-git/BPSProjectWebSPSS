import { NextRequest, NextResponse } from "next/server";
import { roleDashboard, SESSION_COOKIE_NAME, verifySessionToken, type AuthRole } from "@/lib/auth";

const rolePaths: Record<string, AuthRole> = {
  "/bps": "BPS",
  "/diskominfo": "DISKOMINFO",
  "/bapperida": "BAPPERIDA",
  "/lokus": "LOKUS_PRIORITAS",
};

function requiredRole(pathname: string) {
  const match = Object.keys(rolePaths).find((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`));
  return match ? rolePaths[match] : null;
}

export async function proxy(request: NextRequest) {
  const token = request.cookies.get(SESSION_COOKIE_NAME)?.value;
  const session = token ? await verifySessionToken(token) : null;
  const pathname = request.nextUrl.pathname;

  if (pathname === "/login" && session) return NextResponse.redirect(new URL(roleDashboard[session.role], request.url));

  const required = requiredRole(pathname);
  if (!required) return NextResponse.next();
  if (!session) {
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("next", pathname);
    return NextResponse.redirect(loginUrl);
  }
  if (session.role !== required) return NextResponse.redirect(new URL(roleDashboard[session.role], request.url));
  return NextResponse.next();
}

export const config = { matcher: ["/login", "/bps/:path*", "/diskominfo/:path*", "/bapperida/:path*", "/lokus/:path*"] };
