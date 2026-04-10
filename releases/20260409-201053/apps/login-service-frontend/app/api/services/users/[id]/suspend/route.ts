import { NextResponse } from "next/server";
import {
  buildTenantManagementHeaders,
  fetchTenantManagement,
  parseProxyJson,
} from "@/lib/tenant-management-proxy";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function POST(req: Request, context: RouteContext) {
  try {
    const { id } = await context.params;
    const body = await req.json().catch(() => ({}));
    const res = await fetchTenantManagement(`/api/users/${encodeURIComponent(id)}/suspend`, {
      method: "POST",
      headers: buildTenantManagementHeaders(req),
      body: JSON.stringify(body ?? {}),
    });

    const data = await parseProxyJson(res);
    return NextResponse.json(data, { status: res.status });
  } catch (error) {
    console.error("Suspend user API proxy error:", error);
    return NextResponse.json(
      { success: false, message: "Failed to suspend tenant user" },
      { status: 500 },
    );
  }
}
