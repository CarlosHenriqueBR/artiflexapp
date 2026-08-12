import bcrypt from 'bcryptjs';
import { sql } from '@/lib/db';
import { createToken, setSessionCookie, errorResponse, HttpError, type Session } from '@/lib/auth';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

type Row = { id: number; name: string; username: string; role: string; password_hash: string; active: boolean };

export async function POST(req: Request) {
  try {
    const { username, password } = await req.json();
    if (!username || !password) throw new HttpError(400, 'Informe usuário e senha');

    const rows = (await sql`
      SELECT id, name, username, role, password_hash, active
      FROM users WHERE LOWER(username) = LOWER(${String(username).trim()})
    `) as never as Row[];

    const u = rows[0];
    if (!u) throw new HttpError(401, 'Usuário ou senha inválidos');
    if (!u.active) throw new HttpError(403, 'Usuário desativado. Fale com o administrador.');

    const ok = await bcrypt.compare(String(password), u.password_hash);
    if (!ok) throw new HttpError(401, 'Usuário ou senha inválidos');

    const session: Session = {
      id: u.id,
      name: u.name,
      username: u.username,
      role: u.role === 'admin' ? 'admin' : 'atendente',
    };

    await setSessionCookie(await createToken(session));
    return Response.json({ ok: true, user: session });
  } catch (e) {
    return errorResponse(e);
  }
}
