import { sql } from '@/lib/db';
import { requireSession, errorResponse } from '@/lib/auth';
import { hojeSP, diasAtras } from '@/lib/format';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

type Totais = {
  vendas: number;
  faturamento: number;
  custoProduto: number;
  frete: number;
};

/**
 * Números da operação.
 *   Lucro bruto  = faturamento − custo do produto − frete
 *   Lucro líquido = lucro bruto − gasto com anúncios
 * Vendas canceladas não entram em nenhuma conta.
 */
export async function GET(req: Request) {
  try {
    const s = await requireSession();
    const url = new URL(req.url);
    const from = url.searchParams.get('from') || diasAtras(29);
    const to = url.searchParams.get('to') || hojeSP();

    const isAdmin = s.role === 'admin';
    const qUser = url.searchParams.get('userId');
    const userFilter = isAdmin ? (qUser ? Number(qUser) : null) : s.id;

    // ── Totais do período ────────────────────────────────────
    const totRows = (await sql`
      SELECT COUNT(*)::int                       AS vendas,
             COALESCE(SUM(price),0)::float8      AS faturamento,
             COALESCE(SUM(cost),0)::float8       AS "custoProduto",
             COALESCE(SUM(shipping),0)::float8   AS frete
      FROM sales
      WHERE sale_date BETWEEN ${from}::date AND ${to}::date
        AND status <> 'cancelada'
        AND (${userFilter}::int IS NULL OR user_id = ${userFilter}::int)
    `) as never as Totais[];
    const t = totRows[0];

    // Ads é um custo da operação inteira — só o admin vê.
    let ads = 0;
    if (isAdmin) {
      const adRows = (await sql`
        SELECT COALESCE(SUM(amount),0)::float8 AS total
        FROM ad_spend WHERE spend_date BETWEEN ${from}::date AND ${to}::date
      `) as never as { total: number }[];
      ads = adRows[0].total;
    }

    // ── Série diária ─────────────────────────────────────────
    const byDay = await sql`
      WITH dias AS (
        SELECT generate_series(${from}::date, ${to}::date, '1 day'::interval)::date AS d
      ),
      v AS (
        SELECT sale_date AS d,
               COUNT(*)::int AS vendas,
               COALESCE(SUM(price),0)::float8 AS faturamento,
               COALESCE(SUM(cost + shipping),0)::float8 AS custos
        FROM sales
        WHERE sale_date BETWEEN ${from}::date AND ${to}::date
          AND status <> 'cancelada'
          AND (${userFilter}::int IS NULL OR user_id = ${userFilter}::int)
        GROUP BY sale_date
      ),
      a AS (
        SELECT spend_date AS d, SUM(amount)::float8 AS ads
        FROM ad_spend WHERE spend_date BETWEEN ${from}::date AND ${to}::date
        GROUP BY spend_date
      )
      SELECT dias.d::text                              AS data,
             COALESCE(v.vendas,0)                      AS vendas,
             COALESCE(v.faturamento,0)                 AS faturamento,
             CASE WHEN ${isAdmin}::boolean THEN COALESCE(a.ads,0) ELSE 0 END AS ads,
             COALESCE(v.faturamento,0) - COALESCE(v.custos,0)
               - CASE WHEN ${isAdmin}::boolean THEN COALESCE(a.ads,0) ELSE 0 END AS lucro
      FROM dias
      LEFT JOIN v ON v.d = dias.d
      LEFT JOIN a ON a.d = dias.d
      ORDER BY dias.d
    `;

    // ── Desempenho por atendente (admin) ─────────────────────
    let byUser: unknown[] = [];
    if (isAdmin) {
      byUser = await sql`
        SELECT u.id, u.name, u.username, u.active,
               COUNT(s.id)::int                                        AS vendas,
               COALESCE(SUM(s.price),0)::float8                        AS faturamento,
               COALESCE(SUM(s.price - s.cost - s.shipping),0)::float8   AS "lucroBruto",
               COALESCE(AVG(s.price),0)::float8                        AS "ticketMedio",
               (SELECT COUNT(*)::int FROM appointments ap
                 WHERE ap.user_id = u.id
                   AND ap.created_at::date BETWEEN ${from}::date AND ${to}::date) AS agendamentos
        FROM users u
        LEFT JOIN sales s
          ON s.user_id = u.id
         AND s.sale_date BETWEEN ${from}::date AND ${to}::date
         AND s.status <> 'cancelada'
        WHERE u.role = 'atendente'
        GROUP BY u.id, u.name, u.username, u.active
        ORDER BY faturamento DESC, u.name
      `;
    }

    // ── Mix de kits ──────────────────────────────────────────
    const byKit = await sql`
      SELECT k.id, k.name,
             COUNT(s.id)::int                  AS vendas,
             COALESCE(SUM(s.price),0)::float8  AS faturamento
      FROM kits k
      LEFT JOIN sales s
        ON s.kit_id = k.id
       AND s.sale_date BETWEEN ${from}::date AND ${to}::date
       AND s.status <> 'cancelada'
       AND (${userFilter}::int IS NULL OR s.user_id = ${userFilter}::int)
      GROUP BY k.id, k.name, k.sort
      ORDER BY k.sort
    `;

    // ── Feed ao vivo ─────────────────────────────────────────
    const eventos = isAdmin
      ? await sql`SELECT id, kind, title, body, created_at FROM events
                  ORDER BY created_at DESC LIMIT 25`
      : [];

    const lucroBruto = t.faturamento - t.custoProduto - t.frete;
    const lucroLiquido = lucroBruto - ads;

    return Response.json({
      periodo: { from, to },
      totais: {
        vendas: t.vendas,
        faturamento: t.faturamento,
        custoProduto: t.custoProduto,
        frete: t.frete,
        ads,
        lucroBruto,
        lucroLiquido,
        ticketMedio: t.vendas ? t.faturamento / t.vendas : 0,
        margem: t.faturamento ? (lucroLiquido / t.faturamento) * 100 : 0,
        roas: ads ? t.faturamento / ads : 0,
        cpa: t.vendas && ads ? ads / t.vendas : 0,
        lucroPorVenda: t.vendas ? lucroLiquido / t.vendas : 0,
      },
      byDay,
      byUser,
      byKit,
      eventos,
    });
  } catch (e) {
    return errorResponse(e);
  }
}
