'use client';

import { useState } from 'react';
import Shell from './Shell';
import PeriodPicker, { periodos, type Periodo } from './PeriodPicker';
import SaleForm, { type KitOpt } from './SaleForm';
import { ABAS_ADMIN } from './AdminView';
import { Secao, Vazio } from './ui';
import { useLive } from '@/lib/useLive';
import { brl, horaBR, num } from '@/lib/format';

type Venda = {
  id: number;
  customer_name: string;
  phone: string | null;
  kit_name: string;
  price: number;
  cost: number;
  shipping: number;
  status: string;
  city: string | null;
  state: string | null;
  payment_method: string;
  user_name: string;
  created_at: string;
};

export default function AdminVendas({
  nome,
  kits,
  atendentes,
}: {
  nome: string;
  kits: KitOpt[];
  atendentes: { id: number; name: string }[];
}) {
  const [periodo, setPeriodo] = useState<Periodo>(() => periodos()[2]);
  const [userId, setUserId] = useState('');

  const q = `from=${periodo.from}&to=${periodo.to}${userId ? `&userId=${userId}` : ''}`;
  const { data, carregando, recarregar } = useLive<{ sales: Venda[] }>(`/api/sales?${q}&limit=300`);

  const vendas = data?.sales ?? [];
  const total = vendas.reduce((a, v) => a + Number(v.price), 0);
  const lucro = vendas.reduce((a, v) => a + Number(v.price) - Number(v.cost) - Number(v.shipping), 0);

  async function excluir(id: number) {
    if (!confirm('Excluir esta venda? A ação não pode ser desfeita.')) return;
    await fetch(`/api/sales/${id}`, { method: 'DELETE' });
    recarregar();
  }

  async function mudarStatus(id: number, status: string) {
    await fetch(`/api/sales/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status }),
    });
    recarregar();
  }

  return (
    <Shell nome={nome} papel="admin" abas={ABAS_ADMIN}>
      <SaleForm kits={kits} atendentes={atendentes} aoSalvar={recarregar} />

      <PeriodPicker valor={periodo} onChange={setPeriodo} />

      <div>
        <label className="label">Atendente</label>
        <select className="input" value={userId} onChange={(e) => setUserId(e.target.value)}>
          <option value="">Todos</option>
          {atendentes.map((a) => (
            <option key={a.id} value={a.id}>
              {a.name}
            </option>
          ))}
        </select>
      </div>

      <div className="card tnum flex items-center justify-between !py-3">
        <span className="text-[13px] text-ink-secondary">
          {num(vendas.length)} venda{vendas.length === 1 ? '' : 's'}
        </span>
        <span className="text-[13px] text-ink-secondary">
          {brl(total)} · lucro <span style={{ color: 'var(--good)' }}>{brl(lucro)}</span>
        </span>
      </div>

      <Secao titulo="Lançamentos">
        {vendas.length ? (
          <div className="space-y-2">
            {vendas.map((v) => {
              const l = Number(v.price) - Number(v.cost) - Number(v.shipping);
              return (
                <div key={v.id} className="card space-y-2 !py-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="truncate text-[15px] font-semibold text-ink-primary">{v.customer_name}</p>
                      <p className="truncate text-[12.5px] text-ink-muted">
                        {v.kit_name} · {v.user_name} · {horaBR(v.created_at)}
                      </p>
                      <p className="truncate text-[12.5px] text-ink-muted">
                        {v.city ? `${v.city}${v.state ? `/${v.state}` : ''} · ` : ''}
                        {v.payment_method}
                        {v.phone ? ` · ${v.phone}` : ''}
                      </p>
                    </div>
                    <div className="tnum shrink-0 text-right">
                      <p className="text-[15px] font-bold text-ink-primary">{brl(v.price)}</p>
                      <p className="text-[12px]" style={{ color: l >= 0 ? 'var(--good)' : 'var(--bad)' }}>
                        {brl(l)}
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    {['confirmada', 'pendente', 'cancelada'].map((st) => (
                      <button
                        key={st}
                        onClick={() => mudarStatus(v.id, st)}
                        className={`chip ${v.status === st ? 'chip-on' : ''}`}
                      >
                        {st}
                      </button>
                    ))}
                    <button onClick={() => excluir(v.id)} className="chip ml-auto !text-bad">
                      Excluir
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <Vazio texto={carregando ? 'Carregando…' : 'Nenhuma venda nesse filtro.'} />
        )}
      </Secao>
    </Shell>
  );
}
