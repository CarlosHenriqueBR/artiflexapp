import { sql } from '@/lib/db';
import { requireSession, errorResponse, HttpError } from '@/lib/auth';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
  try {
    const s = await requireSession();
    const sub = await req.json();
    if (!sub?.endpoint || !sub?.keys?.p256dh || !sub?.keys?.auth)
      throw new HttpError(400, 'Inscrição inválida');

    await sql`
      INSERT INTO push_subscriptions (user_id, endpoint, p256dh, auth)
      VALUES (${s.id}, ${sub.endpoint}, ${sub.keys.p256dh}, ${sub.keys.auth})
      ON CONFLICT (endpoint) DO UPDATE
        SET user_id = EXCLUDED.user_id, p256dh = EXCLUDED.p256dh, auth = EXCLUDED.auth
    `;
    return Response.json({ ok: true });
  } catch (e) {
    return errorResponse(e);
  }
}

export async function DELETE(req: Request) {
  try {
    await requireSession();
    const { endpoint } = await req.json();
    if (endpoint) await sql`DELETE FROM push_subscriptions WHERE endpoint = ${endpoint}`;
    return Response.json({ ok: true });
  } catch (e) {
    return errorResponse(e);
  }
}
