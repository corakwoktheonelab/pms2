import { NextResponse } from "next/server";
import {
  buildTenantManagementHeaders,
  fetchTenantManagement,
  parseProxyJson,
} from "@/lib/tenant-management-proxy";

export async function GET(req: Request) {
  try {
    const url = new URL(req.url);
    const query = url.search || "";
    const res = await fetchTenantManagement(`/api/users/requests${query}`, {
      method: "GET",
      headers: buildTenantManagementHeaders(req, { includeContentType: false }),
      cache: "no-store",
    });

    const data = await parseProxyJson(res);
    return NextResponse.json(data, { status: res.status });
  } catch (error) {
    console.error("User requests API GET proxy error:", error);
    return NextResponse.json(
      { success: false, message: "Failed to fetch tenant user requests" },
      { status: 500 },
    );
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => ({}));
    const res = await fetchTenantManagement("/api/users/requests", {
      method: "POST",
      headers: buildTenantManagementHeaders(req),
      body: JSON.stringify(body ?? {}),
    });

    const data = await parseProxyJson(res);
    return NextResponse.json(data, { status: res.status });
  } catch (error) {
    console.error("User requests API POST proxy error:", error);
    return NextResponse.json(
      { success: false, message: "Failed to create tenant user request" },
      { status: 500 },
    );
  }
}
