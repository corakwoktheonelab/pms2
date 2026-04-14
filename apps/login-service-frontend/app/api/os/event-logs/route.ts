import { NextResponse } from "next/server";
import { corsNoContent, withCors } from "@/app/api/auth/_lib/cors";
import { resolveSessionFirstAuthHeader } from "@/lib/auth-session-cookie";
import { fetchBackend, parseJsonSafe, BackendUnavailableError } from "@/lib/backend-proxy";

export async function GET(req: Request) {
  try {
    const authHeader = resolveSessionFirstAuthHeader(req);
    if (!authHeader) {
      return withCors(
        req,
        NextResponse.json(
          { success: false, message: "Missing authentication session" },
          { status: 401 },
        ),
      );
    }

    const url = new URL(req.url);
    const query = url.search || "";
    const res = await fetchBackend(`/api/os/event-logs${query}`, {
      method: "GET",
      headers: {
        Authorization: authHeader,
      },
    });

    const data = await parseJsonSafe(res);
    return withCors(req, NextResponse.json(data, { status: res.status }));
  } catch (error) {
    if (error instanceof BackendUnavailableError) {
      return withCors(
        req,
        NextResponse.json(
          { success: false, message: error.message },
          { status: 503 },
        ),
      );
    }
    console.error("os event-logs GET error:", error);
    return withCors(
      req,
      NextResponse.json(
        { success: false, message: "Failed to fetch OS event logs" },
        { status: 500 },
      ),
    );
  }
}

export async function POST(req: Request) {
  try {
    const authHeader = resolveSessionFirstAuthHeader(req);
    if (!authHeader) {
      return withCors(
        req,
        NextResponse.json(
          { success: false, message: "Missing authentication session" },
          { status: 401 },
        ),
      );
    }

    const body = await req.text();
    const res = await fetchBackend("/api/os/event-logs", {
      method: "POST",
      headers: {
        Authorization: authHeader,
        "Content-Type": "application/json",
      },
      body,
    });

    const data = await parseJsonSafe(res);
    return withCors(req, NextResponse.json(data, { status: res.status }));
  } catch (error) {
    if (error instanceof BackendUnavailableError) {
      return withCors(
        req,
        NextResponse.json(
          { success: false, message: error.message },
          { status: 503 },
        ),
      );
    }
    console.error("os event-logs POST error:", error);
    return withCors(
      req,
      NextResponse.json(
        { success: false, message: "Failed to store OS event logs" },
        { status: 500 },
      ),
    );
  }
}

export async function OPTIONS(req: Request) {
  return corsNoContent(req);
}
