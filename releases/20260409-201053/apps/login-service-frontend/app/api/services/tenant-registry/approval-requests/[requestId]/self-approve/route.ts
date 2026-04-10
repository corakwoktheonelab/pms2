import { NextResponse } from 'next/server';

interface RouteContext {
  params: Promise<{ requestId: string }>;
}

export async function POST(req: Request, context: RouteContext) {
  try {
    const { requestId } = await context.params;
    const body = await req.json().catch(() => ({}));
    const authHeader = req.headers.get('authorization');

    const res = await fetch(
      `${process.env.BACKEND_URL}/api/services/tenant-registry/approval-requests/${requestId}/self-approve`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(authHeader ? { Authorization: authHeader } : {}),
        },
        body: JSON.stringify(body ?? {}),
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
    console.error('Tenant registry self-approve API proxy error:', error);
    return NextResponse.json(
      { success: false, message: 'Failed to self-approve registration request' },
      { status: 500 },
    );
  }
}
