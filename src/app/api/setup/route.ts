import bcrypt from 'bcryptjs';
import { sql, SCHEMA_SQL } from '@/lib/db';
import { KITS } from '@/lib/kits';
import { errorResponse, HttpError } from '@/lib/auth';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * Instalação: cria as tabelas, semeia os kits e o primeiro admin.
 * Pode ser rodado quantas vezes quiser (é idempotente).
 *
 *   POST /api/setup   { "secret": "<SETUP_SECRET>" }
 */
export async function POST(req: Request) {
  try {
    const { secret } = await req.json().catch(() => ({ secret: null }));
    if (!process.env.SETUP_SECRET) throw new HttpError(500, 'SETUP_SECRET não configurada');
    if (secret !== process.env.SETUP_SECRET) throw new HttpError(403, 'Senha de instalação incorreta');

    for (const stmt of SCHEMA_SQL) {
      await sql.query(stmt);
    }

    for (const k of KITS) {
      await sql`
        INSERT INTO kits (id, name, units, cost, price, sort)
        VALUES (${k.id}, ${k.name}, ${k.units}, ${k.cost}, ${k.price}, ${k.sort})
        ON CONFLICT (id) DO UPDATE
          SET name = EXCLUDED.name, units = EXCLUDED.units,
              cost = EXCLUDED.cost, price = EXCLUDED.price, sort = EXCLUDED.sort
      `;
    }

    const user = process.env.ADMIN_USER || 'admin';
    const pass = process.env.ADMIN_PASSWORD;
    if (!pass) throw new HttpError(500, 'ADMIN_PASSWORD não configurada');
    const hash = await bcrypt.hash(pass, 10);

    await sql`
      INSERT INTO users (name, username, password_hash, role)
      VALUES (${process.env.ADMIN_NAME || 'Administrador'}, ${user}, ${hash}, 'admin')
      ON CONFLICT (username) DO UPDATE SET password_hash = EXCLUDED.password_hash, role = 'admin'
    `;

    const [{ count: kitCount }] = (await sql`SELECT COUNT(*)::int AS count FROM kits`) as never as [
      { count: number },
    ];

    return Response.json({
      ok: true,
      mensagem: 'Banco criado com sucesso.',
      kits: kitCount,
      admin: user,
    });
  } catch (e) {
    return errorResponse(e);
  }
}
