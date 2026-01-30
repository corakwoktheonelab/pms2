import { NextResponse } from "next/server";

export async function POST(req: Request) {
  try {
    const { organization, email, otp } = await req.json();

    console.log('MFA Verify API Route - Received:', { organization, email, otp: '***' });

    if (!organization || !email || !otp) {
      return NextResponse.json(
        { success: false, message: "Missing MFA verification fields" },
        { status: 400 }
      );
    }

    const backendUrl = `${process.env.BACKEND_URL}/api/auth/verify-mfa`;
    console.log('MFA Verify API Route - Calling backend:', backendUrl);

    // Call your backend API (NestJS)
    const res = await fetch(backendUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        companyCode: organization,
        email,
        token: otp,
      }),
    });

    console.log('MFA Verify API Route - Backend response status:', res.status);

    const data = await res.json();
    console.log('MFA Verify API Route - Backend response data:', data);

    if (!res.ok) {
      return NextResponse.json(
        { success: false, message: data.message || "MFA verification failed" },
        { status: 401 }
      );
    }

    // Successful MFA verification → return JWT
    return NextResponse.json({
      success: true,
      token: data.token,
    });
  } catch (err) {
    console.error('MFA Verify API Route - Error:', err);
    return NextResponse.json(
      { success: false, message: "MFA verification error" },
      { status: 500 }
    );
  }
}