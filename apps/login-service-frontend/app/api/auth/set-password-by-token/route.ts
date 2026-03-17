import { NextResponse } from "next/server";
import { BackendUnavailableError, fetchBackend, parseJsonSafe } from "@/lib/backend-proxy";

export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => ({}));

    const res = await fetchBackend("/api/auth/set-password-by-token", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body ?? {}),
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
    console.error("Set password by token API proxy error:", error);
    return NextResponse.json(
      { success: false, message: "Failed to set password" },
      { status: 500 },
    );
  }
}
