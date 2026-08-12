'use client';

import { useState } from 'react';
import Shell from './Shell';
import PushToggle from './PushToggle';
import PeriodPicker, { periodos, type Periodo } from './PeriodPicker';
import { GraficoDiario, GraficoBarras } from './Charts';
import { StatTile, Secao, Vazio } from './ui';
import { useLive } from '@/lib/useLive';
import { brl, horaBR, hojeSP, num } from '@/lib/format';

export const ABAS_ADMIN = [
  { href: '/admin', label: 'Visão geral' },
  { href: '/admin/vendas', label: 'Vendas' },
  { href: '/admin/ads', label: 'Anúncios' },
  { href: '/admin/atendentes', label: 'Atendentes' },
];

type Stats = {
  totais: {
    vendas: number;
    faturamento: number;
    custoProduto: number;
    frete: number;
    ads: number;
    lucroBruto: number;
    lucroLiquido: number;
    ticketMedio: number;
    margem: number;
    roas: number;
    cpa: number;
    lucroPorVenda: number;
  };
  byDay: { data: string; vendas: number; faturamento: number; lucro: number; ads: number }[];
  byUser: {
    id: number;
    name: string;
    username: string;
    active: boolean;
    vendas: number;
    faturamento: number;
    lucroBruto: number;
    ticketMedio: number;
    agendamentos: number;
  }[];
  byKit: { id: string; name: string; vendas: number; faturamento: number }[];
  eventos: { id: number; kind: string; title: string; body: string; created_at: string }[];
};

function GastoRapido({ aoSalvar }: { aoSalvar: () => void }) {
  const [valor, setValor] = useState('');
  const [ocupado, setOcupado] = useState(false);
  const [ok, setOk] = useState(false);

  async function salvar(e: React.FormEvent) {
    e.preventDefault();
    setOcupado(true);
    try {
      await fetch('/api/adspend', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ date: hojeSP(), amount: Number(valor) }),
      });
      setOk(true);
      setValor('');
      aoSalvar();
      setTimeout(() => setOk(false), 2500);
    } finally {
      setOcupado(false);
    }
  }

  return (
    <form onSubmit={salvar} className="card flex items-end gap-3">
      <div className="flex-1">
        <label className="label">Gasto com anúncios hoje</label>
        <input
          className="input tnum"
          inputMode="decimal"
          placeholder="0,00"
          value={valor}
          onChange={(e) => setValor(e.target.value.replace(',', '.'))}
        />
      </div>
      <button className="btn-primary shrink-0" disabled={ocupado || !valor}>
        {ok ? 'Salvo' : 'Lançar'}
      </button>
    </form>
  );
}

export default function AdminView({ nome }: { nome: string }) {
  const [periodo, setPeriodo] = useState<Periodo>(() => periodos()[0]);
  const { data, carregando, recarregar } = useLive<Stats>(
    `/api/stats?from=${periodo.from}&to=${periodo.to}`,
  );

  const t = data?.totais;
  const lucroOk = (t?.lucroLiquido ?? 0) >= 0;

  return (
    <Shell nome={nome} papel="admin" abas={ABAS_ADMIN}>
      <PushToggle />
      <PeriodPicker valor={periodo} onChange={setPeriodo} />

      <div className="grid grid-cols-2 gap-3">
        <StatTile rotulo="Faturamento" valor={brl(t?.faturamento ?? 0)} cor="var(--series-1)" detalhe={`${num(t?.vendas ?? 0)} vendas`} />
        <StatTile
          rotulo="Lucro líquido"
          valor={brl(t?.lucroLiquido ?? 0)}
          cor={lucroOk ? 'var(--good)' : 'var(--bad)'}
          detalhe={`margem ${(t?.margem ?? 0).toFixed(1)}%`}
          destaque
        />
        <StatTile rotulo="Anúncios" valor={brl(t?.ads ?? 0)} cor="var(--series-2)" detalhe={t?.cpa ? `CPA ${brl(t.cpa)}` : 'sem gasto lançado'} />
        <StatTile rotulo="ROAS" valor={t?.roas ? `${(t.roas).toFixed(2)}x` : '—'} detalhe="faturamento ÷ anúncios" />
        <StatTile rotulo="Ticket médio" valor={brl(t?.ticketMedio ?? 0)} />
        <StatTile rotulo="Lucro por venda" valor={brl(t?.lucroPorVenda ?? 0)} cor={lucroOk ? 'var(--good)' : 'var(--bad)'} />
      </div>

      <div className="card !py-3">
        <p className="text-[12px] uppercase tracking-wide text-ink-muted">Onde o dinheiro foi</p>
        <div className="tnum mt-2 space-y-1.5 text-[13.5px]">
          <Linha rotulo="Faturamento bruto" valor={t?.faturamento ?? 0} />
          <Linha rotulo="Custo dos produtos" valor={-(t?.custoProduto ?? 0)} />
          <Linha rotulo="Frete (R$ 30 por venda)" valor={-(t?.frete ?? 0)} />
          <Linha rotulo="Anúncios" valor={-(t?.ads ?? 0)} />
          <div className="!mt-2.5 border-t border-line pt-2">
            <Linha rotulo="Lucro líquido" valor={t?.lucroLiquido ?? 0} forte />
          </div>
        </div>
      </div>

      <GastoRapido aoSalvar={recarregar} />

      {data && <GraficoDiario dados={data.byDay} mostrarAds />}

      <Secao titulo="Desempenho por atendente">
        {data?.byUser?.length ? (
          <>
            <GraficoBarras titulo="Faturamento por atendente" dados={data.byUser} cor="#3987e5" />
            <div className="card overflow-x-auto !p-0">
              <table className="w-full text-left text-[13px]">
                <thead>
                  <tr className="border-b border-line text-[11px] uppercase tracking-wide text-ink-muted">
                    <th className="px-3 py-2.5">Atendente</th>
                    <th className="px-3 py-2.5 text-right">Vendas</th>
                    <th className="px-3 py-2.5 text-right">Faturamento</th>
                    <th className="px-3 py-2.5 text-right">Lucro</th>
                    <th className="px-3 py-2.5 text-right">Ticket</th>
                    <th className="px-3 py-2.5 text-right">Agend.</th>
                  </tr>
                </thead>
                <tbody className="tnum">
                  {data.byUser.map((u, i) => (
                    <tr key={u.id} className="border-b border-line/60 last:border-0">
                      <td className="px-3 py-2.5">
                        <span className="mr-1.5 text-ink-muted">{i + 1}.</span>
                        <span className={u.active ? 'text-ink-primary' : 'text-ink-muted line-through'}>{u.name}</span>
                      </td>
                      <td className="px-3 py-2.5 text-right text-ink-secondary">{num(u.vendas)}</td>
                      <td className="px-3 py-2.5 text-right font-semibold text-ink-primary">{brl(u.faturamento)}</td>
                      <td className="px-3 py-2.5 text-right" style={{ color: 'var(--good)' }}>{brl(u.lucroBruto)}</td>
                      <td className="px-3 py-2.5 text-right text-ink-secondary">{brl(u.ticketMedio)}</td>
                      <td className="px-3 py-2.5 text-right text-ink-secondary">{num(u.agendamentos)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="text-[12px] text-ink-muted">
              O lucro por atendente é antes do rateio de anúncios — a coluna mostra quanto cada um gerou
              descontando produto e frete.
            </p>
          </>
        ) : (
          <Vazio texto={carregando ? 'Carregando…' : 'Nenhum atendente cadastrado ainda.'} />
        )}
      </Secao>

      {data && data.byKit.some((k) => k.vendas > 0) && (
        <GraficoBarras titulo="Faturamento por kit" dados={data.byKit} cor="#199e70" />
      )}

      <Secao titulo="Atividade ao vivo">
        {data?.eventos?.length ? (
          <div className="space-y-2">
            {data.eventos.map((e) => (
              <div key={e.id} className="card !py-2.5">
                <div className="flex items-baseline justify-between gap-3">
                  <p className="truncate text-[14px] font-semibold text-ink-primary">{e.title}</p>
                  <span className="shrink-0 text-[11.5px] text-ink-muted">{horaBR(e.created_at)}</span>
                </div>
                <p className="truncate text-[12.5px] text-ink-secondary">{e.body}</p>
              </div>
            ))}
          </div>
        ) : (
          <Vazio texto="Sem movimentação registrada." />
        )}
      </Secao>
    </Shell>
  );
}

function Linha({ rotulo, valor, forte }: { rotulo: string; valor: number; forte?: boolean }) {
  return (
    <div className="flex items-baseline justify-between gap-3">
      <span className={forte ? 'font-semibold text-ink-primary' : 'text-ink-secondary'}>{rotulo}</span>
      <span
        className={forte ? 'text-[16px] font-bold' : 'text-ink-primary'}
        style={{ color: forte ? (valor >= 0 ? 'var(--good)' : 'var(--bad)') : undefined }}
      >
        {brl(valor)}
      </span>
    </div>
  );
}
