import { NextResponse } from "next/server";

export async function POST(req: Request) {
  try {
    const { organization, email } = await req.json();

    console.log('MFA Resend API Route - Received:', { organization, email });

    if (!organization || !email) {
      return NextResponse.json(
        { success: false, message: "Missing MFA resend fields" },
        { status: 400 }
      );
    }

    const backendUrl = `${process.env.BACKEND_URL}/api/auth/resend-mfa`;
    console.log('MFA Resend API Route - Calling backend:', backendUrl);

    // Call your backend API (NestJS)
    const res = await fetch(backendUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        companyCode: organization,
        email,
      }),
    });

    console.log('MFA Resend API Route - Backend response status:', res.status);

    const data = await res.json();
    console.log('MFA Resend API Route - Backend response data:', data);

    if (!res.ok) {
      return NextResponse.json(
        { success: false, message: data.message || "Failed to resend MFA code" },
        { status: 400 }
      );
    }

    // Successful MFA resend
    return NextResponse.json({
      success: true,
      message: "MFA code resent successfully",
    });
  } catch (err) {
    console.error('MFA Resend API Route - Error:', err);
    return NextResponse.json(
      { success: false, message: "MFA resend error" },
      { status: 500 }
    );
  }
}