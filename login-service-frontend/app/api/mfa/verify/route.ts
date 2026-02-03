// app/api/auth/mfa/verify/route.ts
/*
 *  MFA Verification API Route
 *  This route handles Multi-Factor Authentication (MFA) verification requests.
 *  It receives the organization code, user email, and MFA code from the frontend,
 *  forwards them to the backend for verification, and returns the result.
 */

import { NextResponse } from "next/server";

export async function POST(req: Request) {
  try {
    const { organization, email, code } = await req.json();

    if (!organization || !email || !code) {
      return NextResponse.json(
        { success: false, message: "Missing MFA fields" },
        { status: 400 }
      );
    }

    const res = await fetch(
      `${process.env.BACKEND_URL}/api/auth/verify-mfa`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          companyCode: organization, // ✅ align with backend DTO
          email,
          token: code,               // ✅ align with backend DTO
        }),
      }
    );

    const data = await res.json();

    if (!res.ok) {
      return NextResponse.json(
        { success: false, message: data.message || "MFA failed" },
        { status: 401 }
      );
    }

    // ✅ unified auth response contract
    return NextResponse.json({
      success: true,
      mfaRequired: false,
      token: data.token,
      user: data.user,
      redirectUrl: data.redirectUrl || "/dashboard",
    });
  } catch (err) {
    console.error("MFA verify route error:", err);
    return NextResponse.json(
      { success: false, message: "MFA verification error" },
      { status: 500 }
    );
  }
}
