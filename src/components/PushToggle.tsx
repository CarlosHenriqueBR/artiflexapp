'use client';

import { useEffect, useState } from 'react';

function urlBase64ToUint8Array(base64String: string) {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const raw = window.atob(base64);
  const out = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
  return out;
}

type Estado = 'carregando' | 'ativo' | 'inativo' | 'negado' | 'precisa-instalar' | 'indisponivel';

export default function PushToggle() {
  const [estado, setEstado] = useState<Estado>('carregando');
  const [msg, setMsg] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState(false);

  useEffect(() => {
    (async () => {
      if (typeof window === 'undefined') return;

      const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent);
      const instalado =
        window.matchMedia('(display-mode: standalone)').matches ||
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        (navigator as any).standalone === true;

      if (!('serviceWorker' in navigator) || !('PushManager' in window)) {
        setEstado(isIOS && !instalado ? 'precisa-instalar' : 'indisponivel');
        return;
      }
      if (isIOS && !instalado) {
        setEstado('precisa-instalar');
        return;
      }
      if (Notification.permission === 'denied') {
        setEstado('negado');
        return;
      }

      try {
        const reg = await navigator.serviceWorker.register('/sw.js');
        const sub = await reg.pushManager.getSubscription();
        setEstado(sub ? 'ativo' : 'inativo');
      } catch {
        setEstado('indisponivel');
      }
    })();
  }, []);

  async function ativar() {
    setOcupado(true);
    setMsg(null);
    try {
      const perm = await Notification.requestPermission();
      if (perm !== 'granted') {
        setEstado('negado');
        return;
      }

      const chave = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
      if (!chave) {
        setMsg('Chave VAPID não configurada no servidor.');
        return;
      }

      const reg = await navigator.serviceWorker.register('/sw.js');
      await navigator.serviceWorker.ready;

      let sub = await reg.pushManager.getSubscription();
      if (!sub) {
        sub = await reg.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: urlBase64ToUint8Array(chave),
        });
      }

      const r = await fetch('/api/push/subscribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(sub),
      });
      if (!r.ok) throw new Error('Falha ao registrar no servidor');

      setEstado('ativo');
      await fetch('/api/push/test', { method: 'POST' });
      setMsg('Enviei uma notificação de teste.');
    } catch (e) {
      setMsg(e instanceof Error ? e.message : 'Não consegui ativar');
    } finally {
      setOcupado(false);
    }
  }

  async function desativar() {
    setOcupado(true);
    try {
      const reg = await navigator.serviceWorker.getRegistration();
      const sub = await reg?.pushManager.getSubscription();
      if (sub) {
        await fetch('/api/push/subscribe', {
          method: 'DELETE',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ endpoint: sub.endpoint }),
        });
        await sub.unsubscribe();
      }
      setEstado('inativo');
      setMsg(null);
    } finally {
      setOcupado(false);
    }
  }

  if (estado === 'carregando') return null;

  if (estado === 'precisa-instalar') {
    return (
      <div className="card border-series-4/40 bg-series-4/10 text-[13px] leading-relaxed text-ink-secondary">
        <p className="mb-1 font-semibold text-ink-primary">Ative as notificações no iPhone</p>
        No Safari, toque em <b>Compartilhar</b> → <b>Adicionar à Tela de Início</b>. Depois abra o app pelo
        ícone e ative a notificação por aqui. O iOS só permite alerta push depois disso.
      </div>
    );
  }

  if (estado === 'negado') {
    return (
      <div className="card border-bad/40 bg-bad/10 text-[13px] leading-relaxed text-ink-secondary">
        <p className="mb-1 font-semibold text-ink-primary">Notificações bloqueadas</p>
        Libere nas configurações do navegador (ou do app, se instalado) e recarregue esta página.
      </div>
    );
  }

  if (estado === 'indisponivel') return null;

  return (
    <div className="card flex items-center justify-between gap-3">
      <div className="min-w-0">
        <p className="text-[15px] font-semibold text-ink-primary">
          {estado === 'ativo' ? 'Notificações ligadas' : 'Notificações desligadas'}
        </p>
        <p className="truncate text-[13px] text-ink-muted">
          {msg || (estado === 'ativo' ? 'Este aparelho recebe os alertas.' : 'Ative para receber no celular.')}
        </p>
      </div>
      {estado === 'ativo' ? (
        <button onClick={desativar} disabled={ocupado} className="btn-ghost shrink-0 !py-2 !text-[13px]">
          Desligar
        </button>
      ) : (
        <button onClick={ativar} disabled={ocupado} className="btn-primary shrink-0 !py-2 !text-[13px]">
          {ocupado ? 'Ativando…' : 'Ativar'}
        </button>
      )}
    </div>
  );
}
