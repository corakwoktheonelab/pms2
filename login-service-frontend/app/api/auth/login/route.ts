// app/api/auth/login/route.ts
/* Login API route
  - Forwards login requests to the backend NestJS service.
  - Returns JWT token on successful login.
*/
import { NextResponse } from "next/server";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    console.log("BACKEND_URL:", process.env.NEXT_PUBLIC_BACKEND_URL);
    const res = await fetch(`${process.env.NEXT_PUBLIC_BACKEND_URL}/api/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });

    const data = await res.json();

    // 🔑 pass-through only
    return NextResponse.json(data, { status: res.status });

  } catch (err) {
    console.error("API Route - Login error:", err);
    return NextResponse.json(
      { success: false, message: "Login error" },
      { status: 500 }
    );
  }
}
