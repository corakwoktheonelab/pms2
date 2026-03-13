//login-service-frontend/app/api/auth/resend-mfa/route.ts
/* resend MFA code API route
  - Forwards requests to the backend NestJS service to resend MFA codes.
 */

import { NextResponse } from "next/server";
import { BackendUnavailableError, fetchBackend, parseJsonSafe } from "@/lib/backend-proxy";

export async function POST(req: Request) {
  try {
    const body = await req.json();

    const res = await fetchBackend("/api/auth/resend-mfa", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });

    const data = await parseJsonSafe(res);

    // 🔑 pure pass-through
    return NextResponse.json(data, { status: res.status });

  } catch (err) {
    if (err instanceof BackendUnavailableError) {
      return NextResponse.json(
        { success: false, message: err.message },
        { status: 503 }
      );
    }
    console.error("Resend MFA API error:", err);
    return NextResponse.json(
      { success: false, message: "MFA resend error" },
      { status: 500 }
    );
  }
}
