import { NextResponse } from "next/server";
import { corsNoContent, withCors } from "../_lib/cors";

function parseCookies(raw: string | null): Record<string, string> {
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

function resolveAuthHeader(req: Request): string | null {
  const cookieName = process.env.SSO_AUTH_COOKIE_NAME || "sso_at";
  const cookies = parseCookies(req.headers.get("cookie"));
  if (cookies[cookieName]) {
    return `Bearer ${cookies[cookieName]}`;
  }
  const explicit = req.headers.get("authorization");
  if (explicit) return explicit;
  return null;
}

export async function POST(req: Request) {
  try {
    const auth = resolveAuthHeader(req);
    if (!auth) {
      return withCors(req, NextResponse.json({ success: false, message: "Missing authentication session" }, { status: 401 }));
    }

    const body = await req.json().catch(() => ({}));
    const serviceKey = String(body?.serviceKey || "").trim();
    if (!serviceKey) {
      return withCors(req, NextResponse.json({ success: false, message: "serviceKey is required" }, { status: 400 }));
    }

    const res = await fetch(`${process.env.BACKEND_URL}/api/auth/issue-ticket`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: auth,
      },
      body: JSON.stringify({ serviceKey }),
    });

    const data = await res.json().catch(() => null);
    return withCors(req, NextResponse.json(data ?? { success: res.ok }, { status: res.status }));
  } catch (error) {
    console.error("session-ticket route error:", error);
    return withCors(req, NextResponse.json({ success: false, message: "Failed to issue session ticket" }, { status: 500 }));
  }
}

export async function OPTIONS(req: Request) {
  return corsNoContent(req);
}
