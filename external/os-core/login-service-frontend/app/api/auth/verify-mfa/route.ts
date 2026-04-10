// login-service-frontend/app/api/auth/verify-mfa/route.ts
/* MFA verification API route
  - Forwards MFA verification requests to the backend NestJS service.
  - Returns JWT token on successful verification.
*/
import { NextResponse } from "next/server";

function getAuthCookieName(): string {
  return process.env.SSO_AUTH_COOKIE_NAME || "sso_at";
}

function shouldUseSecureCookie(): boolean {
  return process.env.AUTH_COOKIE_SECURE === "true" || process.env.NODE_ENV === "production";
}

function cookieMaxAgeSeconds(): number {
  const raw = Number(process.env.AUTH_COOKIE_MAX_AGE_SECONDS || 8 * 60 * 60);
  if (Number.isFinite(raw) && raw > 0) return Math.floor(raw);
  return 8 * 60 * 60;
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    console.log("/api/auth/verify-mfa BACKEND_URL:", process.env.BACKEND_URL);
    const res = await fetch(
      `${process.env.BACKEND_URL}/api/auth/verify-mfa`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      }
    );

    const data = await res.json();
    const responseBody = { ...data };
    const token = typeof data?.token === "string" ? data.token : null;
    if ("token" in responseBody) {
      delete responseBody.token;
    }

    const nextRes = NextResponse.json(responseBody, { status: res.status });
    if (res.ok && token) {
      nextRes.cookies.set(getAuthCookieName(), token, {
        httpOnly: true,
        secure: shouldUseSecureCookie(),
        sameSite: "lax",
        path: "/",
        maxAge: cookieMaxAgeSeconds(),
      });
    }
    return nextRes;

  } catch (err) {
    console.error("MFA verify API error:", err);
    return NextResponse.json(
      { success: false, message: "MFA verification error" },
      { status: 500 }
    );
  }
}
