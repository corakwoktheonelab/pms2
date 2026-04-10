// app/api/auth/validate/route.ts
/* Validate API route
  - Forwards token validation requests to the backend NestJS service.
*/
import { NextResponse } from 'next/server';

function withCors(req: Request, res: NextResponse): NextResponse {
  const origin = req.headers.get('origin');
  if (!origin) return res;

  try {
    const originUrl = new URL(origin);
    const hostHeader = req.headers.get('x-forwarded-host') || req.headers.get('host') || '';
    const requestHost = hostHeader.split(':')[0].trim();
    if (!requestHost || originUrl.hostname !== requestHost) return res;

    res.headers.set('Access-Control-Allow-Origin', origin);
    res.headers.set('Access-Control-Allow-Credentials', 'true');
    res.headers.set('Access-Control-Allow-Methods', 'GET,POST,OPTIONS');
    res.headers.set('Access-Control-Allow-Headers', 'Content-Type, Authorization');
    res.headers.set('Vary', 'Origin');
  } catch {
    return res;
  }

  return res;
}

function parseCookies(raw: string | null): Record<string, string> {
  if (!raw) return {};
  return raw
    .split(';')
    .map((part) => part.trim())
    .filter(Boolean)
    .reduce<Record<string, string>>((acc, part) => {
      const idx = part.indexOf('=');
      if (idx <= 0) return acc;
      const key = decodeURIComponent(part.slice(0, idx).trim());
      const value = decodeURIComponent(part.slice(idx + 1).trim());
      if (key) acc[key] = value;
      return acc;
    }, {});
}

function resolveAuthHeader(req: Request): string | null {
  const explicit = req.headers.get('authorization');
  if (explicit) return explicit;

  const cookieName = process.env.SSO_AUTH_COOKIE_NAME || 'sso_at';
  const cookies = parseCookies(req.headers.get('cookie'));
  const token = cookies[cookieName];
  return token ? `Bearer ${token}` : null;
}

export async function GET(req: Request) {
  try {
    const authHeader = resolveAuthHeader(req);

    if (!authHeader) {
      return withCors(req, NextResponse.json(
        { success: false, message: 'Missing authentication session' },
        { status: 401 }
      ));
    }

    console.log("/api/auth/validate BACKEND_URL:", process.env.BACKEND_URL);
    const res = await fetch(
      `${process.env.BACKEND_URL}/api/auth/validate`,
      {
        method: 'GET',
        headers: {
          Authorization: authHeader,
        },
      }
    );

    const data = await res.json();

    if (!res.ok) {
      return withCors(req, NextResponse.json(
        { success: false, message: 'Invalid token' },
        { status: 401 }
      ));
    }

    return withCors(req, NextResponse.json({
      success: true,
      user: data.user,
    }));
  } catch (err) {
    console.error('Frontend validate route error:', err);
    return withCors(req, NextResponse.json(
      { success: false, message: 'Validation failed' },
      { status: 500 }
    ));
  }
}

export async function OPTIONS(req: Request) {
  return withCors(req, new NextResponse(null, { status: 204 }));
}
