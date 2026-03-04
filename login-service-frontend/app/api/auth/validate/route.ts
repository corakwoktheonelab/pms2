// app/api/auth/validate/route.ts
/* Validate API route
  - Forwards token validation requests to the backend NestJS service.
*/
import { NextResponse } from 'next/server';
import { BackendUnavailableError, fetchBackend, parseJsonSafe } from '@/lib/backend-proxy';

export async function GET(req: Request) {
  try {
    const authHeader = req.headers.get('authorization');

    if (!authHeader) {
      return NextResponse.json(
        { success: false, message: 'Missing Authorization header' },
        { status: 401 }
      );
    }

    const res = await fetchBackend('/api/auth/validate', {
      method: 'GET',
      headers: {
        Authorization: authHeader,
      },
    });

    const data = await parseJsonSafe(res);

    if (!res.ok) {
      return NextResponse.json(
        { success: false, message: data?.message || 'Invalid token' },
        { status: 401 }
      );
    }

    return NextResponse.json({
      success: true,
      user: data.user,
    });
  } catch (err) {
    if (err instanceof BackendUnavailableError) {
      return NextResponse.json(
        { success: false, message: err.message },
        { status: 503 }
      );
    }
    console.error('Frontend validate route error:', err);
    return NextResponse.json(
      { success: false, message: 'Validation failed' },
      { status: 500 }
    );
  }
}
