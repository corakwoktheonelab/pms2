// app/api/auth/mfa/verify/route.ts
import { NextResponse } from "next/server";

export async function POST(req: Request) {
  try {
    const { organization, email, code, loginAsDelegate } = await req.json();

    if (!organization || !email || !code) {
      return NextResponse.json(
        { success: false, message: "Missing MFA fields" },
        { status: 400 }
      );
    }

    const res = await fetch(`${process.env.BACKEND_URL}/api/auth/verify-mfa`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        organization,
        email,
        otp: code,
      }),
    });

    const data = await res.json();

    if (!res.ok) {
      return NextResponse.json(
        { success: false, message: data.message || "MFA failed" },
        { status: 401 }
      );
    }

    return NextResponse.json({
      success: true,
      token: data.token,
      redirect: data.redirect || "/dashboard",
    });
  } catch (err) {
    return NextResponse.json(
      { success: false, message: "MFA verification error" },
      { status: 500 }
    );
  }
}
