import { NextResponse } from 'next/server';

export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => ({}));
    const authHeader = req.headers.get('authorization');

    const res = await fetch(`${process.env.BACKEND_URL}/api/services/tenant-registry/database-validation`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(authHeader ? { Authorization: authHeader } : {}),
      },
      body: JSON.stringify(body ?? {}),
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
    console.error('Tenant registry database validation API proxy error:', error);
    return NextResponse.json(
      { success: false, message: 'Failed to validate database settings' },
      { status: 500 },
    );
  }
}
