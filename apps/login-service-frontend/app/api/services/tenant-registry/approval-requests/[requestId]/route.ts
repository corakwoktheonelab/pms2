import { NextResponse } from 'next/server';

interface RouteContext {
  params: Promise<{ requestId: string }>;
}

export async function GET(_req: Request, context: RouteContext) {
  try {
    const { requestId } = await context.params;
    const res = await fetch(
      `${process.env.BACKEND_URL}/api/services/tenant-registry/approval-requests/${requestId}`,
      {
        method: 'GET',
        headers: { 'Content-Type': 'application/json' },
        cache: 'no-store',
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
    console.error('Tenant registry approval-request detail API proxy error:', error);
    return NextResponse.json(
      { success: false, message: 'Failed to fetch approval request detail' },
      { status: 500 },
    );
  }
}
