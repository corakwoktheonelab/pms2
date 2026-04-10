// app/api/auth/login/route.ts
/* Login API route
  - Forwards login requests to the backend NestJS service.
  - Returns JWT token on successful login.
*/
import { NextResponse } from "next/server";
import { clearAuthSessionCookie, setAuthSessionCookie } from "@/lib/auth-session-cookie";
import { BackendUnavailableError, fetchBackend, parseJsonSafe } from "@/lib/backend-proxy";

export async function POST(req: Request) {
  try {
    const body = await req.json();

    const res = await fetchBackend("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });

    const data = await parseJsonSafe(res);

    // Seed the login-frontend session cookie so downstream shell/dashboard
    // validation can switch from bearer bootstrap to cookie auth cleanly.
    const response = NextResponse.json(data, { status: res.status });
    const token = typeof data?.token === "string" ? data.token.trim() : "";
    if (res.ok && token) {
      setAuthSessionCookie(response, token, req);
    } else {
      clearAuthSessionCookie(response, req);
    }
    return response;

  } catch (err) {
    if (err instanceof BackendUnavailableError) {
      return NextResponse.json(
        { success: false, message: err.message },
        { status: 503 }
      );
    }
    console.error("API Route - Login error:", err);
    return NextResponse.json(
      { success: false, message: "Login error" },
      { status: 500 }
    );
  }
}
