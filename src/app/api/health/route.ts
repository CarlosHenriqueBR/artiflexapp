import { sql } from '@/lib/db';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * Diagnóstico da instalação. Abra /api/health depois do deploy para
 * saber exatamente o que já está de pé e o que falta configurar.
 * Não expõe segredo nenhum — só diz "configurado / não configurado".
 */
export async function GET() {
  const env = {
    DATABASE_URL: Boolean(process.env.DATABASE_URL),
    AUTH_SECRET: Boolean(process.env.AUTH_SECRET),
    SETUP_SECRET: Boolean(process.env.SETUP_SECRET),
    ADMIN_PASSWORD: Boolean(process.env.ADMIN_PASSWORD),
    VAPID_PUBLIC: Boolean(process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY),
    VAPID_PRIVATE: Boolean(process.env.VAPID_PRIVATE_KEY),
  };

  const faltando = Object.entries(env)
    .filter(([, ok]) => !ok)
    .map(([k]) => k);

  let banco: Record<string, unknown> = { conectado: false };

  if (env.DATABASE_URL) {
    try {
      const rows = (await sql`
        SELECT
          (SELECT COUNT(*)::int FROM information_schema.tables
            WHERE table_schema = 'public') AS tabelas,
          NOW() AT TIME ZONE 'America/Sao_Paulo' AS agora
      `) as never as { tabelas: number; agora: string }[];

      const instalado = rows[0].tabelas >= 7;
      banco = {
        conectado: true,
        tabelas: rows[0].tabelas,
        instalado,
        horaDoBanco: rows[0].agora,
      };

      if (instalado) {
        const c = (await sql`
          SELECT
            (SELECT COUNT(*)::int FROM users)  AS usuarios,
            (SELECT COUNT(*)::int FROM kits)   AS kits,
            (SELECT COUNT(*)::int FROM sales)  AS vendas,
            (SELECT COUNT(*)::int FROM push_subscriptions) AS aparelhos
        `) as never as Record<string, number>[];
        banco = { ...banco, ...c[0] };
      }
    } catch (e) {
      banco = { conectado: false, erro: e instanceof Error ? e.message : 'falha ao conectar' };
    }
  }

  const pronto = faltando.length === 0 && banco.conectado === true && banco.instalado === true;

  return Response.json(
    {
      pronto,
      proximoPasso: !env.DATABASE_URL
        ? 'Conecte o banco Neon e defina DATABASE_URL nas variáveis da Vercel.'
        : !banco.conectado
          ? 'DATABASE_URL existe mas a conexão falhou — confira a connection string.'
          : !banco.instalado
            ? 'Banco conectado. Abra /instalar e rode a instalação com o SETUP_SECRET.'
            : faltando.length
              ? `Falta configurar: ${faltando.join(', ')}`
              : 'Tudo pronto. Entre em /login.',
      variaveisFaltando: faltando,
      banco,
    },
    { status: pronto ? 200 : 503 },
  );
}
