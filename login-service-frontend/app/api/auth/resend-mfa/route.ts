//login-service-frontend/app/api/auth/resend-mfa/route.ts
/* resend MFA code API route
  - Forwards requests to the backend NestJS service to resend MFA codes.
 */

import { NextResponse } from "next/server";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    console.log("/api/auth/resend-mfa BACKEND_URL:", process.env.NEXT_PUBLIC_BACKEND_URL);

    const res = await fetch(
      `${process.env.NEXT_PUBLIC_BACKEND_URL}/api/auth/resend-mfa`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      }
    );

    const data = await res.json();

    // 🔑 pure pass-through
    return NextResponse.json(data, { status: res.status });

  } catch (err) {
    console.error("Resend MFA API error:", err);
    return NextResponse.json(
      { success: false, message: "MFA resend error" },
      { status: 500 }
    );
  }
}
