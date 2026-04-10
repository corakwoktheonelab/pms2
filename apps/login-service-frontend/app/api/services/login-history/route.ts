import { NextResponse } from 'next/server';
import { extractBearerToken, getAuthCookieName, parseCookies, resolveAuthHeader } from '@/lib/auth-session-cookie';

export async function GET(req: Request) {
  try {
    const url = new URL(req.url);
    const query = url.search || '';

    // Prefer the server-set auth cookie over an explicit header.
    // This prevents stale localStorage Bearer tokens from overriding the active login session.
    const cookies = parseCookies(req.headers.get('cookie'));
    const cookieToken = String(cookies[getAuthCookieName()] || '').trim();
    const explicitBearer = extractBearerToken(req.headers.get('authorization'));
    const authHeader = cookieToken
      ? `Bearer ${cookieToken}`
      : (explicitBearer ? `Bearer ${explicitBearer}` : resolveAuthHeader(req));

    const res = await fetch(`${process.env.BACKEND_URL}/api/services/login-history${query}`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        ...(authHeader ? { Authorization: authHeader } : {}),
      },
      cache: 'no-store',
    });

    const text = await res.text();
    let data: any = null;
    try {
      data = text ? JSON.parse(text) : {};
    } catch {
      data = { success: false, message: 'Invalid JSON response from backend' };
    }

    return NextResponse.json(data, { status: res.status });
  } catch (error) {
    console.error('Login history API proxy error:', error);
    return NextResponse.json(
      { success: false, message: 'Failed to fetch login history' },
      { status: 500 },
    );
  }
}
