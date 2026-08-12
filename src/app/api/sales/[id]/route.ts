import { sql } from '@/lib/db';
import { requireSession, errorResponse, HttpError } from '@/lib/auth';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

type Ctx = { params: Promise<{ id: string }> };

export async function PATCH(req: Request, ctx: Ctx) {
  try {
    const s = await requireSession();
    const { id } = await ctx.params;
    const b = await req.json();

    const owner = (await sql`SELECT user_id FROM sales WHERE id = ${Number(id)}`) as never as {
      user_id: number;
    }[];
    if (!owner[0]) throw new HttpError(404, 'Venda não encontrada');
    if (s.role !== 'admin' && owner[0].user_id !== s.id) throw new HttpError(403, 'Sem permissão');

    await sql`
      UPDATE sales SET
        status = COALESCE(${b.status ?? null}, status),
        customer_name = COALESCE(${b.customerName ?? null}, customer_name),
        phone = COALESCE(${b.phone ?? null}, phone),
        notes = COALESCE(${b.notes ?? null}, notes),
        price = COALESCE(${b.price != null ? Number(b.price) : null}, price)
      WHERE id = ${Number(id)}
    `;
    return Response.json({ ok: true });
  } catch (e) {
    return errorResponse(e);
  }
}

export async function DELETE(_req: Request, ctx: Ctx) {
  try {
    const s = await requireSession();
    const { id } = await ctx.params;

    const owner = (await sql`SELECT user_id FROM sales WHERE id = ${Number(id)}`) as never as {
      user_id: number;
    }[];
    if (!owner[0]) throw new HttpError(404, 'Venda não encontrada');
    if (s.role !== 'admin' && owner[0].user_id !== s.id) throw new HttpError(403, 'Sem permissão');

    await sql`DELETE FROM sales WHERE id = ${Number(id)}`;
    return Response.json({ ok: true });
  } catch (e) {
    return errorResponse(e);
  }
}
