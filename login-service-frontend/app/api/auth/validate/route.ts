// app/api/auth/validate/route.ts
/* Validate API route
  - Forwards token validation requests to the backend NestJS service.
*/
import { NextResponse } from 'next/server';

export async function GET(req: Request) {
  try {
    const authHeader = req.headers.get('authorization');

    if (!authHeader) {
      return NextResponse.json(
        { success: false, message: 'Missing Authorization header' },
        { status: 401 }
      );
    }

    console.log("/api/auth/validate BACKEND_URL:", process.env.NEXT_PUBLIC_BACKEND_URL);
    const res = await fetch(
      `${process.env.NEXT_PUBLIC_BACKEND_URL}/api/auth/validate`,
      {
        method: 'GET',
        headers: {
          Authorization: authHeader,
        },
      }
    );

    const data = await res.json();

    if (!res.ok) {
      return NextResponse.json(
        { success: false, message: 'Invalid token' },
        { status: 401 }
      );
    }

    return NextResponse.json({
      success: true,
      user: data.user,
    });
  } catch (err) {
    console.error('Frontend validate route error:', err);
    return NextResponse.json(
      { success: false, message: 'Validation failed' },
      { status: 500 }
    );
  }
}
