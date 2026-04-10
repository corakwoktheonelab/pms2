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
    res.headers.set('Access-Control-Allow-Methods', 'GET,OPTIONS');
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
    const auth = resolveAuthHeader(req);
    if (!auth) {
      return withCors(
        req,
        NextResponse.json(
          { success: false, message: 'Missing authentication session' },
          { status: 401 },
        ),
      );
    }

    const url = new URL(req.url);
    const lang = String(url.searchParams.get('lang') || '').trim();
    const upstreamUrl = new URL(`${process.env.BACKEND_URL}/api/os/manifest`);
    if (lang) {
      upstreamUrl.searchParams.set('lang', lang);
    }

    const res = await fetch(upstreamUrl.toString(), {
      method: 'GET',
      headers: {
        Authorization: auth,
      },
    });

    const data = await res.json().catch(() => null);
    return withCors(req, NextResponse.json(data ?? { success: res.ok }, { status: res.status }));
  } catch (error) {
    console.error('os manifest route error:', error);
    return withCors(
      req,
      NextResponse.json(
        { success: false, message: 'Failed to fetch OS manifest' },
        { status: 500 },
      ),
    );
  }
}

export async function OPTIONS(req: Request) {
  return withCors(req, new NextResponse(null, { status: 204 }));
}
