import bcrypt from 'bcryptjs';
import { sql } from '@/lib/db';
import { requireAdmin, errorResponse, HttpError } from '@/lib/auth';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    await requireAdmin();
    const rows = await sql`
      SELECT id, name, username, role, active, created_at
      FROM users ORDER BY role, name
    `;
    return Response.json({ users: rows });
  } catch (e) {
    return errorResponse(e);
  }
}

export async function POST(req: Request) {
  try {
    await requireAdmin();
    const b = await req.json();
    if (!b.name?.trim()) throw new HttpError(400, 'Informe o nome');
    if (!b.username?.trim()) throw new HttpError(400, 'Informe o usuário de login');
    if (!b.password || String(b.password).length < 4)
      throw new HttpError(400, 'A senha precisa ter ao menos 4 caracteres');

    const exists = (await sql`SELECT id FROM users WHERE LOWER(username) = LOWER(${b.username.trim()})`) as never as unknown[];
    if (exists.length) throw new HttpError(409, 'Já existe um usuário com esse login');

    const hash = await bcrypt.hash(String(b.password), 10);
    const rows = (await sql`
      INSERT INTO users (name, username, password_hash, role)
      VALUES (${b.name.trim()}, ${b.username.trim().toLowerCase()}, ${hash},
              ${b.role === 'admin' ? 'admin' : 'atendente'})
      RETURNING id, name, username, role, active
    `) as never as unknown[];

    return Response.json({ ok: true, user: rows[0] });
  } catch (e) {
    return errorResponse(e);
  }
}
