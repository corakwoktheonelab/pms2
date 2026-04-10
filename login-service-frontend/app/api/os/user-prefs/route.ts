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
    res.headers.set('Access-Control-Allow-Methods', 'GET,PATCH,OPTIONS');
    res.headers.set('Access-Control-Allow-Headers', 'Content-Type, Authorization');
    res.headers.set('Vary', 'Origin');
  } catch {
    return res;
  }
  return res;
}

function parseCookies(raw: string | null): Record<string, string> {
  if (!raw) return {};
  return raw.split(';').map((p) => p.trim()).filter(Boolean).reduce<Record<string, string>>(
    (acc, part) => {
      const idx = part.indexOf('=');
      if (idx <= 0) return acc;
      acc[decodeURIComponent(part.slice(0, idx).trim())] = decodeURIComponent(part.slice(idx + 1).trim());
      return acc;
    },
    {},
  );
}

function resolveAuthHeader(req: Request): string | null {
  const explicit = req.headers.get('authorization');
  if (explicit) return explicit;
  const cookieName = process.env.SSO_AUTH_COOKIE_NAME || 'sso_at';
  const token = parseCookies(req.headers.get('cookie'))[cookieName];
  return token ? `Bearer ${token}` : null;
}

export async function GET(req: Request) {
  try {
    const auth = resolveAuthHeader(req);
    if (!auth) {
      return withCors(req, NextResponse.json({ success: false, message: 'Missing authentication session' }, { status: 401 }));
    }
    const res = await fetch(`${process.env.BACKEND_URL}/api/os/user-prefs`, {
      method: 'GET',
      headers: { Authorization: auth },
    });
    const data = await res.json().catch(() => null);
    return withCors(req, NextResponse.json(data ?? { success: res.ok }, { status: res.status }));
  } catch (error) {
    console.error('os user-prefs GET error:', error);
    return withCors(req, NextResponse.json({ success: false, message: 'Failed to fetch user prefs' }, { status: 500 }));
  }
}

export async function PATCH(req: Request) {
  try {
    const auth = resolveAuthHeader(req);
    if (!auth) {
      return withCors(req, NextResponse.json({ success: false, message: 'Missing authentication session' }, { status: 401 }));
    }
    const url = new URL(req.url);
    const pathname = url.pathname; // e.g. /api/os/user-prefs/recent
    const suffix = pathname.replace(/^\/api\/os\/user-prefs/, '') || '';
    const body = await req.text();
    const res = await fetch(`${process.env.BACKEND_URL}/api/os/user-prefs${suffix}`, {
      method: 'PATCH',
      headers: {
        Authorization: auth,
        'Content-Type': 'application/json',
      },
      body,
    });
    const data = await res.json().catch(() => null);
    return withCors(req, NextResponse.json(data ?? { success: res.ok }, { status: res.status }));
  } catch (error) {
    console.error('os user-prefs PATCH error:', error);
    return withCors(req, NextResponse.json({ success: false, message: 'Failed to update user prefs' }, { status: 500 }));
  }
}

export async function OPTIONS(req: Request) {
  return withCors(req, new NextResponse(null, { status: 204 }));
}
