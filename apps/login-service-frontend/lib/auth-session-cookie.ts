import { NextResponse } from "next/server";

const DEFAULT_COOKIE_NAME = "sso_at";

export function getAuthCookieName() {
  return String(process.env.SSO_AUTH_COOKIE_NAME || DEFAULT_COOKIE_NAME).trim() || DEFAULT_COOKIE_NAME;
}

export function parseCookies(raw: string | null): Record<string, string> {
  if (!raw) return {};
  return raw
    .split(";")
    .map((part) => part.trim())
    .filter(Boolean)
    .reduce<Record<string, string>>((acc, part) => {
      const idx = part.indexOf("=");
      if (idx <= 0) return acc;
      const key = decodeURIComponent(part.slice(0, idx).trim());
      const value = decodeURIComponent(part.slice(idx + 1).trim());
      if (key) acc[key] = value;
      return acc;
    }, {});
}

export function extractBearerToken(authorization: string | null | undefined): string | null {
  const [type, token] = String(authorization || "").trim().split(/\s+/, 2);
  if (type !== "Bearer") return null;
  const normalized = String(token || "").trim();
  return normalized || null;
}

export function resolveAuthHeader(req: Request): string | null {
  const explicit = req.headers.get("authorization");
  if (explicit) return explicit;
  const cookies = parseCookies(req.headers.get("cookie"));
  const token = cookies[getAuthCookieName()];
  return token ? `Bearer ${token}` : null;
}

function resolveCookieSecure(req: Request) {
  const configured = String(process.env.SSO_AUTH_COOKIE_SECURE || "").trim().toLowerCase();
  if (configured === "true") return true;
  if (configured === "false") return false;

  try {
    return new URL(req.url).protocol === "https:";
  } catch {
    return false;
  }
}

function resolveCookieSameSite(secure: boolean): "lax" | "strict" | "none" {
  const configured = String(process.env.SSO_AUTH_COOKIE_SAMESITE || "lax").trim().toLowerCase();
  if (configured === "strict") return "strict";
  if (configured === "none" && secure) return "none";
  return "lax";
}

function decodeJwtExp(token: string): number | null {
  try {
    const [, payload] = String(token || "").split(".");
    if (!payload) return null;
    const normalized = payload.replace(/-/g, "+").replace(/_/g, "/");
    const pad = normalized.length % 4 === 0 ? "" : "=".repeat(4 - (normalized.length % 4));
    const parsed = JSON.parse(Buffer.from(normalized + pad, "base64").toString("utf8")) as { exp?: unknown };
    return typeof parsed.exp === "number" && Number.isFinite(parsed.exp) ? parsed.exp : null;
  } catch {
    return null;
  }
}

export function setAuthSessionCookie(res: NextResponse, token: string, req: Request) {
  const normalizedToken = String(token || "").trim();
  if (!normalizedToken) return;

  const secure = resolveCookieSecure(req);
  const sameSite = resolveCookieSameSite(secure);
  const exp = decodeJwtExp(normalizedToken);
  const nowSeconds = Math.floor(Date.now() / 1000);
  const maxAge = exp && exp > nowSeconds ? exp - nowSeconds : undefined;

  res.cookies.set({
    name: getAuthCookieName(),
    value: normalizedToken,
    httpOnly: true,
    secure,
    sameSite,
    path: "/",
    ...(maxAge ? { maxAge } : {}),
  });
}

export function clearAuthSessionCookie(res: NextResponse, req: Request) {
  const secure = resolveCookieSecure(req);
  const sameSite = resolveCookieSameSite(secure);

  res.cookies.set({
    name: getAuthCookieName(),
    value: "",
    httpOnly: true,
    secure,
    sameSite,
    path: "/",
    maxAge: 0,
    expires: new Date(0),
  });
}
