// app/api/auth/validate/route.ts
/* Validate API route
  - Forwards token validation requests to the backend NestJS service.
*/
import { NextResponse } from 'next/server';
import { corsNoContent, withCors } from '../_lib/cors';
import {
  clearAuthSessionCookie,
  resolveAuthHeader,
  setAuthSessionCookie,
} from '@/lib/auth-session-cookie';
import { BackendUnavailableError, fetchBackend, parseJsonSafe } from '@/lib/backend-proxy';

export async function GET(req: Request) {
  try {
    const authHeader = resolveAuthHeader(req);

    if (!authHeader) {
      return withCors(req, NextResponse.json(
        { success: false, message: 'Missing Authorization header' },
        { status: 401 }
      ));
    }

    const res = await fetchBackend('/api/auth/validate', {
      method: 'GET',
      headers: {
        Authorization: authHeader,
      },
    });

    const data = await parseJsonSafe(res);

    if (!res.ok) {
      const response = NextResponse.json(
        { success: false, message: data?.message || 'Invalid token' },
        { status: 401 }
      );
      clearAuthSessionCookie(response, req);
      return withCors(req, response);
    }

    const response = NextResponse.json({
      success: true,
      user: data.user,
    });
    const authToken = authHeader.replace(/^Bearer\s+/i, '').trim();
    if (authToken) {
      setAuthSessionCookie(response, authToken, req);
    }
    return withCors(req, response);
  } catch (err) {
    if (err instanceof BackendUnavailableError) {
      return withCors(req, NextResponse.json(
        { success: false, message: err.message },
        { status: 503 }
      ));
    }
    console.error('Frontend validate route error:', err);
    return withCors(req, NextResponse.json(
      { success: false, message: 'Validation failed' },
      { status: 500 }
    ));
  }
}

export async function OPTIONS(req: Request) {
  return corsNoContent(req);
}
