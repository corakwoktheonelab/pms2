import { NextResponse } from "next/server";

export function withCors(req: Request, res: NextResponse): NextResponse {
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

export function corsNoContent(req: Request) {
  return withCors(req, new NextResponse(null, { status: 204 }));
}
