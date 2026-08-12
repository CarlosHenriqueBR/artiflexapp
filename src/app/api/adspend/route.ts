import { sql } from '@/lib/db';
import { requireAdmin, errorResponse, HttpError } from '@/lib/auth';
import { hojeSP, diasAtras } from '@/lib/format';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  try {
    await requireAdmin();
    const url = new URL(req.url);
    const from = url.searchParams.get('from') || diasAtras(30);
    const to = url.searchParams.get('to') || hojeSP();

    const rows = await sql`
      SELECT id, spend_date::text AS spend_date, amount::float8 AS amount, source
      FROM ad_spend
      WHERE spend_date BETWEEN ${from}::date AND ${to}::date
      ORDER BY spend_date DESC
    `;
    return Response.json({ adSpend: rows });
  } catch (e) {
    return errorResponse(e);
  }
}

/** Lança (ou atualiza) o gasto de anúncios de um dia. */
export async function POST(req: Request) {
  try {
    await requireAdmin();
    const b = await req.json();
    const date = b.date || hojeSP();
    if (b.amount == null || b.amount === '') throw new HttpError(400, 'Informe o valor gasto');

    await sql`
      INSERT INTO ad_spend (spend_date, amount, source)
      VALUES (${date}::date, ${Number(b.amount)}, ${b.source || 'facebook'})
      ON CONFLICT (spend_date) DO UPDATE SET amount = EXCLUDED.amount, source = EXCLUDED.source
    `;
    return Response.json({ ok: true });
  } catch (e) {
    return errorResponse(e);
  }
}

export async function DELETE(req: Request) {
  try {
    await requireAdmin();
    const id = new URL(req.url).searchParams.get('id');
    if (!id) throw new HttpError(400, 'id obrigatório');
    await sql`DELETE FROM ad_spend WHERE id = ${Number(id)}`;
    return Response.json({ ok: true });
  } catch (e) {
    return errorResponse(e);
  }
}
