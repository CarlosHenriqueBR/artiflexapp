import bcrypt from 'bcryptjs';
import { sql } from '@/lib/db';
import { requireAdmin, errorResponse, HttpError } from '@/lib/auth';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

type Ctx = { params: Promise<{ id: string }> };

export async function PATCH(req: Request, ctx: Ctx) {
  try {
    const me = await requireAdmin();
    const { id } = await ctx.params;
    const uid = Number(id);
    const b = await req.json();

    if (b.password) {
      if (String(b.password).length < 4) throw new HttpError(400, 'Senha muito curta');
      const hash = await bcrypt.hash(String(b.password), 10);
      await sql`UPDATE users SET password_hash = ${hash} WHERE id = ${uid}`;
    }

    if (b.active != null) {
      if (uid === me.id && b.active === false) throw new HttpError(400, 'Você não pode desativar a si mesmo');
      await sql`UPDATE users SET active = ${Boolean(b.active)} WHERE id = ${uid}`;
    }

    if (b.name) await sql`UPDATE users SET name = ${String(b.name).trim()} WHERE id = ${uid}`;

    if (b.role) {
      if (uid === me.id) throw new HttpError(400, 'Você não pode mudar o próprio papel');
      await sql`UPDATE users SET role = ${b.role === 'admin' ? 'admin' : 'atendente'} WHERE id = ${uid}`;
    }

    return Response.json({ ok: true });
  } catch (e) {
    return errorResponse(e);
  }
}

export async function DELETE(_req: Request, ctx: Ctx) {
  try {
    const me = await requireAdmin();
    const { id } = await ctx.params;
    const uid = Number(id);
    if (uid === me.id) throw new HttpError(400, 'Você não pode excluir a si mesmo');
    await sql`DELETE FROM users WHERE id = ${uid}`;
    return Response.json({ ok: true });
  } catch (e) {
    return errorResponse(e);
  }
}
