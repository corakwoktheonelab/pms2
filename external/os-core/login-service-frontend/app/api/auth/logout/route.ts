import { NextResponse } from "next/server";

function withCors(req: Request, res: NextResponse): NextResponse {
  const origin = req.headers.get("origin");
  if (!origin) return res;

  try {
    const originUrl = new URL(origin);
    const hostHeader = req.headers.get("x-forwarded-host") || req.headers.get("host") || "";
    const requestHost = hostHeader.split(":")[0].trim();
    if (!requestHost || originUrl.hostname !== requestHost) return res;

    res.headers.set("Access-Control-Allow-Origin", origin);
    res.headers.set("Access-Control-Allow-Credentials", "true");
    res.headers.set("Access-Control-Allow-Methods", "GET,POST,OPTIONS");
    res.headers.set("Access-Control-Allow-Headers", "Content-Type, Authorization");
    res.headers.set("Vary", "Origin");
  } catch {
    return res;
  }

  return res;
}

function getAuthCookieName(): string {
  return process.env.SSO_AUTH_COOKIE_NAME || "sso_at";
}

function shouldUseSecureCookie(): boolean {
  return process.env.AUTH_COOKIE_SECURE === "true" || process.env.NODE_ENV === "production";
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

  const cookieName = getAuthCookieName();
  const cookies = parseCookies(req.headers.get('cookie'));
  const token = cookies[cookieName];
  return token ? `Bearer ${token}` : null;
}

export async function POST(req: Request) {
  const authHeader = resolveAuthHeader(req);
  if (authHeader && process.env.BACKEND_URL) {
    try {
      await fetch(`${process.env.BACKEND_URL}/api/auth/logout`, {
        method: 'POST',
        headers: {
          Authorization: authHeader,
        },
      });
    } catch {
      // Continue clearing cookie even if backend revoke call fails.
    }
  }

  const res = NextResponse.json({ success: true });
  res.cookies.set(getAuthCookieName(), "", {
    httpOnly: true,
    secure: shouldUseSecureCookie(),
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
  return withCors(req, res);
}

export async function OPTIONS(req: Request) {
  return withCors(req, new NextResponse(null, { status: 204 }));
}
