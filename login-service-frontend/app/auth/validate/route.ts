// app/api/auth/validate/route.ts
import { NextResponse} from "next/server";

export async function GET(req: Request) {
  const auth = req.headers.get("authorization");

  if (!auth) {
    return NextResponse.json({ success: false }, { status: 401 });
  }

  const res = await fetch(`${process.env.NEXT_PUBLIC_BACKEND_URL}/api/auth/validate`, {
    headers: { Authorization: auth },
  });

  const data = await res.json();

  if (!res.ok) {
    return NextResponse.json({ success: false }, { status: 401 });
  }

  return NextResponse.json({
    success: true,
    user: data.user,
  });
}
