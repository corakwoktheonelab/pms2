import { NextResponse } from "next/server";
import { BackendUnavailableError, fetchBackend, parseJsonSafe } from "@/lib/backend-proxy";

export async function POST(req: Request) {
  try {
    const authHeader = req.headers.get("authorization");

    const res = await fetchBackend("/api/auth/logout-all", {
      method: "POST",
      headers: authHeader ? { Authorization: authHeader } : {},
    });

    const data = await parseJsonSafe(res);
    return NextResponse.json(data, { status: res.status });
  } catch (error) {
    if (error instanceof BackendUnavailableError) {
      return NextResponse.json(
        { success: false, message: error.message },
        { status: 503 },
      );
    }

    console.error("Logout-all API proxy error:", error);
    return NextResponse.json(
      { success: false, message: "Failed to logout from all sessions" },
      { status: 500 },
    );
  }
}
