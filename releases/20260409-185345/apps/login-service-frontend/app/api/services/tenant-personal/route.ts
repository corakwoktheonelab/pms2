import { NextResponse } from 'next/server';

async function proxyTenantPersonal(req: Request, method: 'GET' | 'PATCH') {
  try {
    const authHeader = req.headers.get('authorization');
    const rawBody = method === 'PATCH' ? await req.text() : null;

    const res = await fetch(`${process.env.BACKEND_URL}/api/services/tenant-personal`, {
      method,
      headers: {
        'Content-Type': 'application/json',
        ...(authHeader ? { Authorization: authHeader } : {}),
      },
      body: method === 'PATCH' ? rawBody : undefined,
      cache: 'no-store',
    });

    const text = await res.text();
    let data: any = null;

    try {
      data = text ? JSON.parse(text) : {};
    } catch {
      data = { success: false, message: 'Invalid JSON response from backend' };
    }

    return NextResponse.json(data, { status: res.status });
  } catch (error) {
    console.error(`Tenant personal API ${method} proxy error:`, error);
    return NextResponse.json(
      { success: false, message: method === 'PATCH' ? 'Failed to update tenant personal data' : 'Failed to fetch tenant personal data' },
      { status: 500 },
    );
  }
}

export async function GET(req: Request) {
  return proxyTenantPersonal(req, 'GET');
}

export async function PATCH(req: Request) {
  return proxyTenantPersonal(req, 'PATCH');
}
