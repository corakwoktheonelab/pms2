import { NextResponse } from "next/server";
import { corsNoContent, withCors } from "../_lib/cors";
import { clearAuthSessionCookie, resolveAuthHeader } from "@/lib/auth-session-cookie";
import { BackendUnavailableError, fetchBackend, parseJsonSafe } from "@/lib/backend-proxy";

export async function POST(req: Request) {
  try {
    const authHeader = resolveAuthHeader(req);
    let status = 200;
    let data: unknown = { success: true };

    if (authHeader) {
      const res = await fetchBackend("/api/auth/logout-all", {
        method: "POST",
        headers: { Authorization: authHeader },
      });

      status = res.status;
      data = await parseJsonSafe(res);
    }

    const response = NextResponse.json(data, { status });
    clearAuthSessionCookie(response, req);
    return withCors(req, response);
  } catch (error) {
    if (error instanceof BackendUnavailableError) {
      return withCors(req, NextResponse.json(
        { success: false, message: error.message },
        { status: 503 },
      ));
    }

    console.error("Logout-all API proxy error:", error);
    return withCors(req, NextResponse.json(
      { success: false, message: "Failed to logout from all sessions" },
      { status: 500 },
    ));
  }
}

export async function OPTIONS(req: Request) {
  return corsNoContent(req);
}
