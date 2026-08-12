import { sql } from '@/lib/db';
import { requireSession, errorResponse, HttpError } from '@/lib/auth';
import { notify } from '@/lib/push';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  try {
    const s = await requireSession();
    const url = new URL(req.url);
    const userFilter =
      s.role === 'admin' ? (url.searchParams.get('userId') ? Number(url.searchParams.get('userId')) : null) : s.id;

    const rows = await sql`
      SELECT a.id, a.customer_name, a.phone, a.scheduled_at, a.notes, a.status,
             a.created_at, u.name AS user_name, u.id AS user_id
      FROM appointments a
      JOIN users u ON u.id = a.user_id
      WHERE (${userFilter}::int IS NULL OR a.user_id = ${userFilter}::int)
        AND a.scheduled_at > NOW() - INTERVAL '7 days'
      ORDER BY a.scheduled_at ASC
      LIMIT 200
    `;
    return Response.json({ appointments: rows });
  } catch (e) {
    return errorResponse(e);
  }
}

export async function POST(req: Request) {
  try {
    const s = await requireSession();
    const b = await req.json();

    if (!b.customerName?.trim()) throw new HttpError(400, 'Informe o nome do cliente');
    if (!b.scheduledAt) throw new HttpError(400, 'Informe a data e hora do agendamento');

    const rows = (await sql`
      INSERT INTO appointments (user_id, customer_name, phone, scheduled_at, notes)
      VALUES (${s.id}, ${String(b.customerName).trim()}, ${b.phone || null},
              ${b.scheduledAt}::timestamptz, ${b.notes || null})
      RETURNING id
    `) as never as { id: number }[];

    const quando = new Intl.DateTimeFormat('pt-BR', {
      timeZone: 'America/Sao_Paulo',
      day: '2-digit',
      month: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(b.scheduledAt));

    await notify(
      'agendamento',
      {
        title: ` Agendamento feito — ${s.name}`,
        body: `${String(b.customerName).trim()} · ${quando}${b.phone ? ` · ${b.phone}` : ''}`,
        url: '/admin',
        tag: `agd-${rows[0].id}`,
      },
      { role: 'admin' },
      s.id,
    );

    return Response.json({ ok: true, id: rows[0].id });
  } catch (e) {
    return errorResponse(e);
  }
}

export async function PATCH(req: Request) {
  try {
    const s = await requireSession();
    const b = await req.json();
    if (!b.id) throw new HttpError(400, 'id obrigatório');

    const owner = (await sql`SELECT user_id FROM appointments WHERE id = ${Number(b.id)}`) as never as {
      user_id: number;
    }[];
    if (!owner[0]) throw new HttpError(404, 'Agendamento não encontrado');
    if (s.role !== 'admin' && owner[0].user_id !== s.id) throw new HttpError(403, 'Sem permissão');

    await sql`UPDATE appointments SET status = ${b.status || 'agendado'} WHERE id = ${Number(b.id)}`;
    return Response.json({ ok: true });
  } catch (e) {
    return errorResponse(e);
  }
}
