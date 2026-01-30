// app/api/auth/mfa/resend/route.ts
import { NextResponse } from "next/server";

export async function POST(req: Request) {
  try {
    const { organization, email } = await req.json();

    if (!organization || !email) {
      return NextResponse.json(
        { success: false, message: "Missing fields" },
        { status: 400 }
      );
    }

    const res = await fetch(`${process.env.BACKEND_URL}/api/auth/resend-mfa`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        organization,
        email,
      }),
    });

    const data = await res.json();

    if (!res.ok) {
      return NextResponse.json(
        { success: false, message: data.message || "Could not resend MFA code" },
        { status: 400 }
      );
    }

    return NextResponse.json({
      success: true,
      message: "MFA code resent",
    });
  } catch (err) {
    console.error(err);
    return NextResponse.json(
      { success: false, message: "Resend error" },
      { status: 500 }
    );
  }
}
