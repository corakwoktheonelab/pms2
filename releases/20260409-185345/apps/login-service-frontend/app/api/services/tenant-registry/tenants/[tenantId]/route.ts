import { NextResponse } from 'next/server';

interface RouteContext {
  params: Promise<{ tenantId: string }>;
}

export async function PATCH(req: Request, context: RouteContext) {
  try {
    const { tenantId } = await context.params;
    const body = await req.json();
    const authHeader = req.headers.get('authorization');

    const res = await fetch(
      `${process.env.BACKEND_URL}/api/services/tenant-registry/tenants/${tenantId}`,
      {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          ...(authHeader ? { Authorization: authHeader } : {}),
        },
        body: JSON.stringify(body),
      },
    );

    const text = await res.text();
    let data: any = null;
    try {
      data = text ? JSON.parse(text) : {};
    } catch {
      data = { success: false, message: 'Invalid JSON response from backend' };
    }

    return NextResponse.json(data, { status: res.status });
  } catch (error) {
    console.error('Tenant registry tenant PATCH proxy error:', error);
    return NextResponse.json(
      { success: false, message: 'Failed to update tenant registry' },
      { status: 500 },
    );
  }
}
