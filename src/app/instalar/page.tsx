'use client';

import { useState } from 'react';

export default function InstalarPage() {
  const [secret, setSecret] = useState('');
  const [msg, setMsg] = useState<string | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState(false);

  async function instalar(e: React.FormEvent) {
    e.preventDefault();
    setOcupado(true);
    setMsg(null);
    setErro(null);
    try {
      const r = await fetch('/api/setup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ secret }),
      });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error || 'Falhou');
      setMsg(`Pronto! ${j.kits} kits cadastrados. Entre com o usuário "${j.admin}".`);
    } catch (e) {
      setErro(e instanceof Error ? e.message : 'Erro');
    } finally {
      setOcupado(false);
    }
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-6 px-5">
      <div className="text-center">
        <h1 className="text-[24px] font-bold text-ink-primary">Instalação</h1>
        <p className="mt-1 max-w-xs text-[13.5px] leading-relaxed text-ink-secondary">
          Cria as tabelas no banco, cadastra os kits do ARTICUFLEX e o primeiro administrador.
          Pode rodar mais de uma vez sem problema.
        </p>
      </div>

      <form onSubmit={instalar} className="card w-full max-w-sm space-y-4">
        <div>
          <label className="label">Senha de instalação (SETUP_SECRET)</label>
          <input type="password" className="input" value={secret} onChange={(e) => setSecret(e.target.value)} />
        </div>
        {erro && <p className="rounded-xl border border-bad/40 bg-bad/10 px-3 py-2.5 text-[13px] text-ink-secondary">{erro}</p>}
        {msg && <p className="rounded-xl border border-good/40 bg-good/10 px-3 py-2.5 text-[13px] text-ink-secondary">{msg}</p>}
        <button className="btn-primary w-full" disabled={ocupado || !secret}>
          {ocupado ? 'Instalando…' : 'Instalar banco'}
        </button>
        <a href="/login" className="block text-center text-[13px] text-ink-muted underline">
          Ir para o login
        </a>
      </form>
    </div>
  );
}
