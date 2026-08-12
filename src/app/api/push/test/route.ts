import { requireSession, errorResponse } from '@/lib/auth';
import { sendPush } from '@/lib/push';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** Dispara uma notificação de teste para o próprio usuário. */
export async function POST() {
  try {
    const s = await requireSession();
    const r = await sendPush(
      {
        title: ' Notificações ativas',
        body: `Tudo certo, ${s.name.split(' ')[0]}. Você vai receber os alertas aqui.`,
        url: s.role === 'admin' ? '/admin' : '/dashboard',
        tag: 'teste',
      },
      { userIds: [s.id] },
    );
    return Response.json({ ok: true, ...r });
  } catch (e) {
    return errorResponse(e);
  }
}
