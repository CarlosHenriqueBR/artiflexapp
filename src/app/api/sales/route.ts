import { sql, FRETE_FIXO } from '@/lib/db';
import { requireSession, errorResponse, HttpError } from '@/lib/auth';
import { notify } from '@/lib/push';
import { brl, hojeSP } from '@/lib/format';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** Lista vendas. Atendente só enxerga as próprias. */
export async function GET(req: Request) {
  try {
    const s = await requireSession();
    const url = new URL(req.url);
    const from = url.searchParams.get('from') || hojeSP();
    const to = url.searchParams.get('to') || hojeSP();
    const limit = Math.min(Number(url.searchParams.get('limit') || 200), 500);

    // Atendente é sempre travado no próprio id.
    const userFilter =
      s.role === 'admin' ? (url.searchParams.get('userId') ? Number(url.searchParams.get('userId')) : null) : s.id;

    const rows = await sql`
      SELECT s.id, s.customer_name, s.phone, s.city, s.state, s.payment_method, s.status,
             s.price::float8 AS price, s.cost::float8 AS cost, s.shipping::float8 AS shipping,
             s.notes, s.sale_date::text AS sale_date, s.created_at,
             k.name AS kit_name, k.id AS kit_id,
             u.name AS user_name, u.id AS user_id
      FROM sales s
      JOIN kits k ON k.id = s.kit_id
      JOIN users u ON u.id = s.user_id
      WHERE s.sale_date BETWEEN ${from}::date AND ${to}::date
        AND (${userFilter}::int IS NULL OR s.user_id = ${userFilter}::int)
      ORDER BY s.created_at DESC
      LIMIT ${limit}
    `;

    return Response.json({ sales: rows });
  } catch (e) {
    return errorResponse(e);
  }
}

/** Cadastra uma venda. */
export async function POST(req: Request) {
  try {
    const s = await requireSession();
    const b = await req.json();

    if (!b.kitId) throw new HttpError(400, 'Selecione o kit vendido');
    if (!b.customerName?.trim()) throw new HttpError(400, 'Informe o nome do cliente');

    const kits = (await sql`SELECT id, name, cost::float8 AS cost, price::float8 AS price
                            FROM kits WHERE id = ${b.kitId}`) as never as {
      id: string;
      name: string;
      cost: number;
      price: number;
    }[];
    const kit = kits[0];
    if (!kit) throw new HttpError(400, 'Kit não encontrado');

    // Admin pode lançar venda no nome de um atendente; atendente só no próprio.
    const targetUser = s.role === 'admin' && b.userId ? Number(b.userId) : s.id;

    // Preço pode ser ajustado (desconto/upsell); custo vem sempre da tabela.
    const price = b.price != null && b.price !== '' ? Number(b.price) : kit.price;
    const shipping = b.shipping != null && b.shipping !== '' ? Number(b.shipping) : FRETE_FIXO;
    const saleDate = b.saleDate || hojeSP();

    const rows = (await sql`
      INSERT INTO sales (user_id, kit_id, customer_name, phone, city, state,
                         payment_method, status, price, cost, shipping, notes, sale_date)
      VALUES (${targetUser}, ${kit.id}, ${String(b.customerName).trim()}, ${b.phone || null},
              ${b.city || null}, ${b.state || null}, ${b.paymentMethod || 'pix'},
              ${b.status || 'confirmada'}, ${price}, ${kit.cost}, ${shipping},
              ${b.notes || null}, ${saleDate}::date)
      RETURNING id
    `) as never as { id: number }[];

    const lucro = price - kit.cost - shipping;

    await notify(
      'venda',
      {
        title: ` Venda — ${s.name}`,
        body: `${kit.name} · ${brl(price)} · lucro ${brl(lucro)} · ${String(b.customerName).trim()}`,
        url: '/admin',
        tag: `venda-${rows[0].id}`,
      },
      { role: 'admin' },
      s.id,
    );

    return Response.json({ ok: true, id: rows[0].id, lucro });
  } catch (e) {
    return errorResponse(e);
  }
}
