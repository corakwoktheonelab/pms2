// app/api/auth/login/route.ts
/* Login API route
  - Forwards login requests to the backend NestJS service.
  - Returns JWT token on successful login.
*/
import { NextResponse } from "next/server";

const BACKEND_CANDIDATES = [
  process.env.BACKEND_URL,
  process.env.BACKEND_URL_FALLBACK,
  "http://host.docker.internal:39999",
].filter(Boolean) as string[];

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

async function postWithFallback(body: any) {
  let lastError: any = null;

  for (const baseUrl of BACKEND_CANDIDATES) {
    try {
      console.log("BACKEND_URL candidate:", baseUrl);
      const res = await fetch(`${baseUrl}/api/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      return res;
    } catch (err) {
      lastError = err;
      console.warn("Login upstream failed:", baseUrl, err);
    }
  }

  throw lastError || new Error("All backend candidates failed");
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const res = await postWithFallback(body);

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
    console.error("API Route - Login error:", err);
    return NextResponse.json(
      { success: false, message: "Login error" },
      { status: 500 }
    );
  }
}
