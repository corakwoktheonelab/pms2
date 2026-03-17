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
    const res = await fetchTenantManagement(`/api/users/requests/${encodeURIComponent(id)}/self-approve`, {
      method: "POST",
      headers: buildTenantManagementHeaders(req),
      body: JSON.stringify(body ?? {}),
    });

    const data = await parseProxyJson(res);
    return NextResponse.json(data, { status: res.status });
  } catch (error) {
    console.error("User request self-approve API proxy error:", error);
    return NextResponse.json(
      { success: false, message: "Failed to self-approve tenant user request" },
      { status: 500 },
    );
  }
}
