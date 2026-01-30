/*  app/api/auth/login/route.ts  
 */
import { NextResponse } from "next/server";

export async function POST(req: Request) {
  try {
    const { organization, account, password } = await req.json();

    console.log('API Route - Received:', { organization, account, password: '***' });
    console.log('API Route - BACKEND_URL:', process.env.BACKEND_URL);

    if (!organization || !account || !password) {
      return NextResponse.json(
        { success: false, message: "Missing login fields" },
        { status: 400 }
      );
    }

    const backendUrl = `${process.env.BACKEND_URL}/api/auth/login`;
    console.log('API Route - Calling backend:', backendUrl);

    // Call your backend API (NestJS)
    const res = await fetch(backendUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        companyCode: organization,
        account: account,
        password,
      }),
    });

    console.log('API Route - Backend response status:', res.status);
    console.log('API Route - Backend response headers:', Object.fromEntries(res.headers.entries()));

    const data = await res.json();
    console.log('API Route - Backend response data:', data);

    if (!res.ok) {
      return NextResponse.json(
        { success: false, message: data.message || "Login failed" },
        { status: 401 }
      );
    }

    // MFA required → redirect frontend to MFA verification
    if (data.mfaRequired) {
      return NextResponse.json({
        success: true,
        mfaRequired: true,
        email: account,
        organization,
      });
    }

    // Successful login → return JWT
    return NextResponse.json({
      success: true,
      token: data.token,
    });
  } catch (err) {
    console.error('API Route - Error:', err);
    return NextResponse.json(
      { success: false, message: "Login error" },
      { status: 500 }
    );
  }
}
