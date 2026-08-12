import webpush from 'web-push';
import { sql } from './db';

let configured = false;

function configure(): boolean {
  if (configured) return true;
  const pub = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
  const priv = process.env.VAPID_PRIVATE_KEY;
  if (!pub || !priv) return false;
  webpush.setVapidDetails(process.env.VAPID_SUBJECT || 'mailto:admin@articuflex.app', pub, priv);
  configured = true;
  return true;
}

export type PushPayload = {
  title: string;
  body: string;
  url?: string;
  tag?: string;
};

type Target = { role?: 'admin' | 'atendente'; userIds?: number[] };

/**
 * Envia push para os alvos. Nunca lança — falha de notificação
 * não pode derrubar o cadastro de uma venda.
 */
export async function sendPush(payload: PushPayload, target: Target = { role: 'admin' }) {
  try {
    if (!configure()) {
      console.warn('[push] VAPID não configurado — notificação ignorada');
      return { sent: 0, skipped: true };
    }

    let subs: { id: number; endpoint: string; p256dh: string; auth: string }[] = [];

    if (target.userIds?.length) {
      subs = (await sql`
        SELECT id, endpoint, p256dh, auth FROM push_subscriptions
        WHERE user_id = ANY(${target.userIds}::int[])
      `) as never;
    } else if (target.role) {
      subs = (await sql`
        SELECT ps.id, ps.endpoint, ps.p256dh, ps.auth
        FROM push_subscriptions ps
        JOIN users u ON u.id = ps.user_id
        WHERE u.role = ${target.role} AND u.active = TRUE
      `) as never;
    } else {
      subs = (await sql`SELECT id, endpoint, p256dh, auth FROM push_subscriptions`) as never;
    }

    const body = JSON.stringify(payload);
    let sent = 0;

    await Promise.all(
      subs.map(async (s) => {
        try {
          await webpush.sendNotification(
            { endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } },
            body,
          );
          sent++;
        } catch (err: unknown) {
          const status = (err as { statusCode?: number })?.statusCode;
          // 404/410 = inscrição morta, limpa do banco
          if (status === 404 || status === 410) {
            await sql`DELETE FROM push_subscriptions WHERE id = ${s.id}`;
          } else {
            console.error('[push] falha', status);
          }
        }
      }),
    );

    return { sent, skipped: false };
  } catch (e) {
    console.error('[push] erro geral', e);
    return { sent: 0, skipped: true };
  }
}

/** Registra o evento no feed ao vivo e dispara o push. */
export async function notify(
  kind: string,
  payload: PushPayload,
  target: Target = { role: 'admin' },
  userId?: number,
) {
  try {
    await sql`INSERT INTO events (kind, title, body, user_id)
              VALUES (${kind}, ${payload.title}, ${payload.body}, ${userId ?? null})`;
  } catch (e) {
    console.error('[events] falha ao registrar', e);
  }
  return sendPush(payload, target);
}
