'use client';

import { useState } from 'react';
import Shell from './Shell';
import { ABAS_ADMIN } from './AdminView';
import { Secao, Vazio } from './ui';
import { useLive } from '@/lib/useLive';

type Usuario = {
  id: number;
  name: string;
  username: string;
  role: string;
  active: boolean;
};

export default function AdminAtendentes({ nome }: { nome: string }) {
  const { data, carregando, recarregar } = useLive<{ users: Usuario[] }>('/api/users', 20000);

  const [novoNome, setNovoNome] = useState('');
  const [novoUser, setNovoUser] = useState('');
  const [novaSenha, setNovaSenha] = useState('');
  const [papel, setPapel] = useState('atendente');
  const [erro, setErro] = useState<string | null>(null);
  const [ok, setOk] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState(false);

  async function criar(e: React.FormEvent) {
    e.preventDefault();
    setOcupado(true);
    setErro(null);
    setOk(null);
    try {
      const r = await fetch('/api/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: novoNome, username: novoUser, password: novaSenha, role: papel }),
      });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error || 'Não consegui criar');
      setOk(`${novoNome} criado. Login: ${novoUser.toLowerCase()}`);
      setNovoNome('');
      setNovoUser('');
      setNovaSenha('');
      recarregar();
    } catch (e) {
      setErro(e instanceof Error ? e.message : 'Erro');
    } finally {
      setOcupado(false);
    }
  }

  async function alternar(u: Usuario) {
    await fetch(`/api/users/${u.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ active: !u.active }),
    });
    recarregar();
  }

  async function trocarSenha(u: Usuario) {
    const senha = prompt(`Nova senha para ${u.name}:`);
    if (!senha) return;
    const r = await fetch(`/api/users/${u.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password: senha }),
    });
    const j = await r.json();
    alert(r.ok ? 'Senha atualizada.' : j.error);
  }

  async function excluir(u: Usuario) {
    if (!confirm(`Excluir ${u.name}? As vendas dele também serão apagadas.`)) return;
    const r = await fetch(`/api/users/${u.id}`, { method: 'DELETE' });
    if (!r.ok) alert((await r.json()).error);
    recarregar();
  }

  const users = data?.users ?? [];

  return (
    <Shell nome={nome} papel="admin" abas={ABAS_ADMIN}>
      <form onSubmit={criar} className="card space-y-3.5">
        <h3 className="text-[16px] font-semibold text-ink-primary">Novo acesso</h3>
        <div>
          <label className="label">Nome</label>
          <input className="input" value={novoNome} onChange={(e) => setNovoNome(e.target.value)} placeholder="João Pereira" />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="label">Login</label>
            <input
              className="input"
              autoCapitalize="none"
              value={novoUser}
              onChange={(e) => setNovoUser(e.target.value)}
              placeholder="joao"
            />
          </div>
          <div>
            <label className="label">Senha</label>
            <input className="input" value={novaSenha} onChange={(e) => setNovaSenha(e.target.value)} placeholder="mín. 4 caracteres" />
          </div>
        </div>
        <div>
          <label className="label">Tipo</label>
          <select className="input" value={papel} onChange={(e) => setPapel(e.target.value)}>
            <option value="atendente">Atendente</option>
            <option value="admin">Administrador</option>
          </select>
        </div>

        {erro && <p className="rounded-xl border border-bad/40 bg-bad/10 px-3 py-2 text-[13px] text-ink-secondary">{erro}</p>}
        {ok && <p className="rounded-xl border border-good/40 bg-good/10 px-3 py-2 text-[13px] text-ink-secondary">{ok}</p>}

        <button className="btn-primary w-full" disabled={ocupado}>
          {ocupado ? 'Criando…' : 'Criar acesso'}
        </button>
      </form>

      <Secao titulo="Equipe">
        {users.length ? (
          <div className="space-y-2">
            {users.map((u) => (
              <div key={u.id} className="card space-y-2.5 !py-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className={`truncate text-[15px] font-semibold ${u.active ? 'text-ink-primary' : 'text-ink-muted line-through'}`}>
                      {u.name}
                    </p>
                    <p className="truncate text-[12.5px] text-ink-muted">
                      {u.username} · {u.role === 'admin' ? 'administrador' : 'atendente'}
                    </p>
                  </div>
                  <span className={`chip shrink-0 ${u.active ? 'chip-on' : ''}`}>{u.active ? 'ativo' : 'inativo'}</span>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button onClick={() => trocarSenha(u)} className="chip">
                    Trocar senha
                  </button>
                  <button onClick={() => alternar(u)} className="chip">
                    {u.active ? 'Desativar' : 'Reativar'}
                  </button>
                  <button onClick={() => excluir(u)} className="chip ml-auto !text-bad">
                    Excluir
                  </button>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <Vazio texto={carregando ? 'Carregando…' : 'Nenhum usuário cadastrado.'} />
        )}
      </Secao>
    </Shell>
  );
}
