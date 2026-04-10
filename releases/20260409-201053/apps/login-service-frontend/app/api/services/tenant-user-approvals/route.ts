import { NextResponse } from 'next/server';

export async function GET(req: Request) {
  try {
    const url = new URL(req.url);
    const query = url.search || '';
    const authHeader = req.headers.get('authorization');

    const res = await fetch(`${process.env.BACKEND_URL}/api/services/tenant-registry/tenant-user-approvals${query}`, {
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
    console.error('Tenant user approvals API GET proxy error:', error);
    return NextResponse.json(
      { success: false, message: 'Failed to fetch tenant user approvals' },
      { status: 500 },
    );
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => ({}));
    const authHeader = req.headers.get('authorization');

    const res = await fetch(`${process.env.BACKEND_URL}/api/services/tenant-registry/tenant-user-approvals`, {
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
    console.error('Tenant user approvals API POST proxy error:', error);
    return NextResponse.json(
      { success: false, message: 'Failed to submit tenant user approval requests' },
      { status: 500 },
    );
  }
}
