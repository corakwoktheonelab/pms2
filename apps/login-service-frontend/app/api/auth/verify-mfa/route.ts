// login-service-frontend/app/api/auth/verify-mfa/route.ts
/* MFA verification API route
  - Forwards MFA verification requests to the backend NestJS service.
  - Returns JWT token on successful verification.
*/
import { NextResponse } from "next/server";
import { clearAuthSessionCookie, setAuthSessionCookie } from "@/lib/auth-session-cookie";
import { BackendUnavailableError, fetchBackend, parseJsonSafe } from "@/lib/backend-proxy";

export async function POST(req: Request) {
  try {
    const body = await req.json();

    const res = await fetchBackend("/api/auth/verify-mfa", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });

    const data = await parseJsonSafe(res);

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
    console.error("MFA verify API error:", err);
    return NextResponse.json(
      { success: false, message: "MFA verification error" },
      { status: 500 }
    );
  }
}
