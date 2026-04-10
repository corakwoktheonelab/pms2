import { NextResponse } from "next/server";
import { randomUUID } from "node:crypto";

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

/**
 * SSO Bridge Creation Endpoint
 *
 * Flow:
 * 1. Called by dashboard when opening CRA service iframe
 * 2. Validates user has active central session
 * 3. Fetches current user context from central backend
 * 4. Creates ephemeral bridge in Redis
 * 5. Returns bridgeId for CRA service to exchange
 *
 * Request body:
 * {
 *   "serviceKey": "consultancy-portal",
 *   "targetService": "consultancy-portal"  // optional, for validation
 * }
 *
 * Response:
 * {
 *   "success": true,
 *   "bridgeId": "uuid",
 *   "expiresIn": 60
 * }
 */
export async function POST(req: Request) {
  try {
    const auth = resolveAuthHeader(req);
    if (!auth) {
      return withCors(
        req,
        NextResponse.json(
          { success: false, message: "Missing authentication session" },
          { status: 401 }
        )
      );
    }

    const body = await req.json().catch(() => ({}));
    const serviceKey = String(body?.serviceKey || "").trim().toLowerCase();
    const targetService = String(body?.targetService || serviceKey || "").trim().toLowerCase();

    if (!serviceKey) {
      return withCors(
        req,
        NextResponse.json(
          { success: false, message: "serviceKey is required" },
          { status: 400 }
        )
      );
    }

    // Fetch current session context from central backend
    const contextRes = await fetch(
      `${process.env.BACKEND_URL}/api/auth/validate`,
      {
        method: "GET",
        headers: {
          Authorization: auth,
        },
      }
    );

    if (!contextRes.ok) {
      return withCors(
        req,
        NextResponse.json(
          { success: false, message: "Failed to validate session" },
          { status: contextRes.status }
        )
      );
    }

    const contextData = await contextRes.json().catch(() => null);
    const user = contextData?.user;

    if (!user?.sub || !user?.sid || !user?.companyCode) {
      return withCors(
        req,
        NextResponse.json(
          { success: false, message: "Invalid session context" },
          { status: 401 }
        )
      );
    }

    // Create bridge ID
    const bridgeId = randomUUID();
    const ttlSeconds = 60; // 60-second bridge TTL

    // Prepare bridge data (will be stored in Redis by backend)
    const bridgeData = {
      userId: user.sub,
      sid: user.sid,
      email: user.email,
      companyCode: user.companyCode,
      accountType: user.accountType,
      tenantId: user.tenantId || null,
      targetService,
      createdAt: new Date().toISOString(),
    };

    // Store bridge in Redis via central backend bridge-store endpoint.
    const storeRes = await fetch(`${process.env.BACKEND_URL}/api/auth/bridge-store`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: auth,
      },
      body: JSON.stringify({
        bridgeId,
        data: bridgeData,
        ttl: ttlSeconds,
      }),
    }).catch(() => null);

    // Even if Redis storage fails temporarily, return bridgeId
    // CRA service will retry if Redis lookup fails
    if (!storeRes?.ok) {
      console.warn(`[SSO Bridge] Failed to store bridge ${bridgeId} in Redis`);
    }

    return withCors(
      req,
      NextResponse.json({
        success: true,
        bridgeId,
        targetService,
        expiresIn: ttlSeconds,
      })
    );
  } catch (error) {
    console.error("SSO bridge route error:", error);
    return withCors(
      req,
      NextResponse.json(
        { success: false, message: "Failed to create SSO bridge" },
        { status: 500 }
      )
    );
  }
}

export async function OPTIONS(req: Request) {
  return withCors(req, new NextResponse(null, { status: 204 }));
}
