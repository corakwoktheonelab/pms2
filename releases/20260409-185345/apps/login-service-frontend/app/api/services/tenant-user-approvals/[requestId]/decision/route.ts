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
      `${process.env.BACKEND_URL}/api/services/tenant-registry/tenant-user-approvals/${requestId}/decision`,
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
    console.error('Tenant user approval decision API proxy error:', error);
    return NextResponse.json(
      { success: false, message: 'Failed to process tenant user approval decision' },
      { status: 500 },
    );
  }
}
