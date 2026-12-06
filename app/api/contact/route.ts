import { NextResponse } from 'next/server';

export async function POST(request: Request) {
  try {
    const contentType = request.headers.get('content-type') || '';
    let firstname = '';
    let lastname = '';
    let email = '';
    let message = '';

    if (contentType.includes('application/json')) {
      const body = (await request.json()) as Record<string, unknown>;
      firstname = String(body.firstname ?? '').trim();
      lastname = String(body.lastname ?? '').trim();
      email = String(body.email ?? '').trim();
      message = String(body.message ?? '').trim();
    } else {
      const formData = await request.formData();
      firstname = String(formData.get('firstname') ?? '').trim();
      lastname = String(formData.get('lastname') ?? '').trim();
      email = String(formData.get('email') ?? '').trim();
      message = String(formData.get('message') ?? '').trim();
    }

    if (!firstname || !lastname || !email || !message) {
      return NextResponse.json({ ok: false, error: 'Missing required fields' }, { status: 400 });
    }

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ ok: false, error: 'Invalid request' }, { status: 400 });
  }
}
