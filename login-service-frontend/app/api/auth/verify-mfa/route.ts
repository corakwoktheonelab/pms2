// login-service-frontend/app/api/auth/verify-mfa/route.ts
/* MFA verification API route
  - Forwards MFA verification requests to the backend NestJS service.
  - Returns JWT token on successful verification.
*/
import { NextResponse } from "next/server";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    console.log("/api/auth/verify-mfa BACKEND_URL:", process.env.NEXT_PUBLIC_BACKEND_URL);
    const res = await fetch(
      `${process.env.NEXT_PUBLIC_BACKEND_URL}/api/auth/verify-mfa`,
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
    console.error("MFA verify API error:", err);
    return NextResponse.json(
      { success: false, message: "MFA verification error" },
      { status: 500 }
    );
  }
}
