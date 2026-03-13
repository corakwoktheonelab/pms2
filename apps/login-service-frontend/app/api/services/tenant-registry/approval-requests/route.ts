import { NextResponse } from 'next/server';

export async function GET(req: Request) {
  try {
    const url = new URL(req.url);
    const query = url.search || '';
    const authHeader = req.headers.get('authorization');
    const res = await fetch(`${process.env.BACKEND_URL}/api/services/tenant-registry/approval-requests${query}`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        ...(authHeader ? { Authorization: authHeader } : {}),
      },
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
    console.error('Tenant registry approval-requests API GET proxy error:', error);
    return NextResponse.json(
      { success: false, message: 'Failed to fetch tenant approval requests' },
      { status: 500 },
    );
  }
}
