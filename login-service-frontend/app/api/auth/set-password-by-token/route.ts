import { NextResponse } from "next/server";

export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => ({}));

    const res = await fetch(`${process.env.BACKEND_URL}/api/auth/set-password-by-token`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body ?? {}),
    });

    const text = await res.text();
    let data: any = {};
    try {
      data = text ? JSON.parse(text) : {};
    } catch {
      data = { success: false, message: "Invalid JSON response from backend" };
    }

    return NextResponse.json(data, { status: res.status });
  } catch (error) {
    console.error("Set password by token API proxy error:", error);
    return NextResponse.json(
      { success: false, message: "Failed to set password" },
      { status: 500 },
    );
  }
}

