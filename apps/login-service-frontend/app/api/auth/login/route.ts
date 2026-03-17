// app/api/auth/login/route.ts
/* Login API route
  - Forwards login requests to the backend NestJS service.
  - Returns JWT token on successful login.
*/
import { NextResponse } from "next/server";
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

    // 🔑 pass-through only
    return NextResponse.json(data, { status: res.status });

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
