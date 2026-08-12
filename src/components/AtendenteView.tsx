'use client';

import { useState } from 'react';
import Shell from './Shell';
import PushToggle from './PushToggle';
import PeriodPicker, { periodos, type Periodo } from './PeriodPicker';
import SaleForm, { type KitOpt } from './SaleForm';
import AppointmentForm from './AppointmentForm';
import { GraficoDiario, GraficoBarras } from './Charts';
import { StatTile, Secao, Vazio } from './ui';
import { useLive } from '@/lib/useLive';
import { brl, horaBR, num } from '@/lib/format';

type Stats = {
  totais: {
    vendas: number;
    faturamento: number;
    custoProduto: number;
    frete: number;
    lucroBruto: number;
    lucroLiquido: number;
    ticketMedio: number;
    margem: number;
  };
  byDay: { data: string; vendas: number; faturamento: number; lucro: number; ads: number }[];
  byKit: { id: string; name: string; vendas: number; faturamento: number }[];
};

type Venda = {
  id: number;
  customer_name: string;
  kit_name: string;
  price: number;
  cost: number;
  shipping: number;
  status: string;
  city: string | null;
  state: string | null;
  created_at: string;
};

type Agenda = {
  id: number;
  customer_name: string;
  phone: string | null;
  scheduled_at: string;
  status: string;
};

export default function AtendenteView({ nome, kits }: { nome: string; kits: KitOpt[] }) {
  const [periodo, setPeriodo] = useState<Periodo>(() => periodos()[0]);
  const q = `from=${periodo.from}&to=${periodo.to}`;

  const stats = useLive<Stats>(`/api/stats?${q}`);
  const vendas = useLive<{ sales: Venda[] }>(`/api/sales?${q}&limit=100`);
  const agenda = useLive<{ appointments: Agenda[] }>('/api/appointments');

  const recarregar = () => {
    stats.recarregar();
    vendas.recarregar();
    agenda.recarregar();
  };

  const t = stats.data?.totais;

  return (
    <Shell nome={nome} papel="atendente" abas={[{ href: '/dashboard', label: 'Meu painel' }]}>
      <PushToggle />

      <div className="space-y-3">
        <SaleForm kits={kits} aoSalvar={recarregar} />
        <AppointmentForm aoSalvar={recarregar} />
      </div>

      <PeriodPicker valor={periodo} onChange={setPeriodo} />

      <div className="grid grid-cols-2 gap-3">
        <StatTile rotulo="Minhas vendas" valor={num(t?.vendas ?? 0)} detalhe={periodo.label} />
        <StatTile rotulo="Faturamento" valor={brl(t?.faturamento ?? 0)} cor="var(--series-1)" />
        <StatTile
          rotulo="Lucro gerado"
          valor={brl(t?.lucroBruto ?? 0)}
          cor="var(--good)"
          detalhe={`margem ${(t?.margem ?? 0).toFixed(1)}%`}
          destaque
        />
        <StatTile rotulo="Ticket médio" valor={brl(t?.ticketMedio ?? 0)} />
      </div>

      <p className="text-[12px] leading-relaxed text-ink-muted">
        Lucro = valor cobrado − custo do produto ({brl(t?.custoProduto ?? 0)} no período) − frete
        ({brl(t?.frete ?? 0)}). O gasto com anúncios entra só na visão do administrador.
      </p>

      {stats.data && <GraficoDiario dados={stats.data.byDay} />}

      {stats.data && stats.data.byKit.some((k) => k.vendas > 0) && (
        <GraficoBarras titulo="Meu mix de kits" dados={stats.data.byKit} cor="#199e70" />
      )}

      <Secao titulo={`Vendas — ${periodo.label}`}>
        {vendas.data?.sales?.length ? (
          <div className="space-y-2">
            {vendas.data.sales.map((v) => {
              const lucro = Number(v.price) - Number(v.cost) - Number(v.shipping);
              return (
                <div key={v.id} className="card flex items-center justify-between gap-3 !py-3">
                  <div className="min-w-0">
                    <p className="truncate text-[15px] font-semibold text-ink-primary">{v.customer_name}</p>
                    <p className="truncate text-[12.5px] text-ink-muted">
                      {v.kit_name} · {horaBR(v.created_at)}
                      {v.city ? ` · ${v.city}${v.state ? `/${v.state}` : ''}` : ''}
                      {v.status !== 'confirmada' ? ` · ${v.status}` : ''}
                    </p>
                  </div>
                  <div className="tnum shrink-0 text-right">
                    <p className="text-[15px] font-bold text-ink-primary">{brl(v.price)}</p>
                    <p className="text-[12px]" style={{ color: lucro >= 0 ? 'var(--good)' : 'var(--bad)' }}>
                      {brl(lucro)}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <Vazio texto={stats.carregando ? 'Carregando…' : 'Nenhuma venda nesse período ainda.'} />
        )}
      </Secao>

      <Secao titulo="Meus agendamentos">
        {agenda.data?.appointments?.length ? (
          <div className="space-y-2">
            {agenda.data.appointments.map((a) => (
              <div key={a.id} className="card flex items-center justify-between gap-3 !py-3">
                <div className="min-w-0">
                  <p className="truncate text-[15px] font-semibold text-ink-primary">{a.customer_name}</p>
                  <p className="truncate text-[12.5px] text-ink-muted">
                    {horaBR(a.scheduled_at)}
                    {a.phone ? ` · ${a.phone}` : ''}
                  </p>
                </div>
                <span className="chip shrink-0">{a.status}</span>
              </div>
            ))}
          </div>
        ) : (
          <Vazio texto="Nenhum agendamento nos próximos dias." />
        )}
      </Secao>
    </Shell>
  );
}
