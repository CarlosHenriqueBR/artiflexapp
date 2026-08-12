'use client';

import { Suspense, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';

function Form() {
  const router = useRouter();
  const params = useSearchParams();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [erro, setErro] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState(false);

  async function enviar(e: React.FormEvent) {
    e.preventDefault();
    setOcupado(true);
    setErro(null);
    try {
      const r = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password }),
      });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error || 'Não consegui entrar');
      const destino = params.get('next') || (j.user.role === 'admin' ? '/admin' : '/dashboard');
      router.replace(destino);
      router.refresh();
    } catch (e) {
      setErro(e instanceof Error ? e.message : 'Erro');
      setOcupado(false);
    }
  }

  return (
    <form onSubmit={enviar} className="card w-full max-w-sm space-y-4">
      <div>
        <label className="label" htmlFor="u">
          Usuário
        </label>
        <input
          id="u"
          className="input"
          autoCapitalize="none"
          autoComplete="username"
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          placeholder="seu.usuario"
        />
      </div>
      <div>
        <label className="label" htmlFor="p">
          Senha
        </label>
        <input
          id="p"
          type="password"
          className="input"
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="••••••••"
        />
      </div>

      {erro && (
        <p className="rounded-xl border border-bad/40 bg-bad/10 px-3 py-2.5 text-[13px] text-ink-secondary">
          {erro}
        </p>
      )}

      <button className="btn-primary w-full" disabled={ocupado}>
        {ocupado ? 'Entrando…' : 'Entrar'}
      </button>
    </form>
  );
}

export default function LoginPage() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-6 px-5">
      <div className="text-center">
        <h1 className="text-[26px] font-bold tracking-tight text-ink-primary">ARTICUFLEX</h1>
        <p className="mt-1 text-[14px] text-ink-secondary">Painel de vendas da equipe</p>
      </div>
      <Suspense fallback={<div className="card w-full max-w-sm text-ink-muted">Carregando…</div>}>
        <Form />
      </Suspense>
      <p className="max-w-xs text-center text-[12px] leading-relaxed text-ink-muted">
        Dica: no celular, adicione este site à tela de início para receber as notificações como um app.
      </p>
    </div>
  );
}
