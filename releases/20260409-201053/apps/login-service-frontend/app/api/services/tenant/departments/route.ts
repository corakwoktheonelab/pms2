import { NextResponse } from "next/server";
import {
  buildTenantManagementHeaders,
  fetchTenantManagement,
  parseProxyJson,
} from "@/lib/tenant-management-proxy";

export async function GET(req: Request) {
  try {
    const res = await fetchTenantManagement("/api/tenant/departments", {
      method: "GET",
      headers: buildTenantManagementHeaders(req, { includeContentType: false }),
      cache: "no-store",
    });

    const data = await parseProxyJson(res);
    return NextResponse.json(data, { status: res.status });
  } catch (error) {
    console.error("Tenant departments API proxy error:", error);
    return NextResponse.json(
      { success: false, message: "Failed to fetch tenant departments" },
      { status: 500 },
    );
  }
}
