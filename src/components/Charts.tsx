'use client';

import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { brl, diaCurto, num } from '@/lib/format';

const S1 = '#3987e5'; // faturamento
const S2 = '#199e70'; // lucro
const S3 = '#d95926'; // ads

type Dia = { data: string; vendas: number; faturamento: number; lucro: number; ads: number };

/* eslint-disable @typescript-eslint/no-explicit-any */
function TooltipBox(props: any) {
  const { active, payload, label } = props;
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-xl border border-line bg-surface-2 px-3 py-2 shadow-xl">
      <p className="mb-1.5 text-[12px] font-semibold text-ink-primary">{String(label)}</p>
      {payload.map((p: any, i: number) => (
        <p key={i} className="flex items-center gap-2 text-[12px] text-ink-secondary">
          <span className="h-2 w-2 rounded-sm" style={{ background: p.color }} />
          {p.name}
          <span className="tnum ml-auto font-semibold text-ink-primary">{brl(Number(p.value))}</span>
        </p>
      ))}
    </div>
  );
}

const eixoY = (v: number) => (Math.abs(v) >= 1000 ? `${num(v / 1000, 0)}k` : num(v));

/** Faturamento × lucro líquido por dia. Mesma unidade, um só eixo. */
export function GraficoDiario({ dados, mostrarAds = false }: { dados: Dia[]; mostrarAds?: boolean }) {
  const d = dados.map((x) => ({ ...x, dia: diaCurto(x.data) }));

  return (
    <div className="card">
      <p className="mb-3 text-[15px] font-semibold text-ink-primary">Faturamento e lucro por dia</p>
      <div className="h-56 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={d} margin={{ top: 6, right: 8, bottom: 0, left: -12 }}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} />
            <XAxis dataKey="dia" tickLine={false} axisLine={false} minTickGap={18} />
            <YAxis tickFormatter={eixoY} tickLine={false} axisLine={false} width={44} />
            <Tooltip content={<TooltipBox />} cursor={{ stroke: '#55554f', strokeWidth: 1 }} />
            <Legend
              iconType="plainline"
              wrapperStyle={{ fontSize: 12, color: 'var(--text-secondary)', paddingTop: 6 }}
            />
            <Line
              type="monotone"
              dataKey="faturamento"
              name="Faturamento"
              stroke={S1}
              strokeWidth={2}
              dot={false}
              activeDot={{ r: 4, strokeWidth: 2, stroke: 'var(--surface-1)' }}
            />
            <Line
              type="monotone"
              dataKey="lucro"
              name="Lucro líquido"
              stroke={S2}
              strokeWidth={2}
              dot={false}
              activeDot={{ r: 4, strokeWidth: 2, stroke: 'var(--surface-1)' }}
            />
            {mostrarAds && (
              <Line
                type="monotone"
                dataKey="ads"
                name="Anúncios"
                stroke={S3}
                strokeWidth={2}
                strokeDasharray="4 3"
                dot={false}
                activeDot={{ r: 4, strokeWidth: 2, stroke: 'var(--surface-1)' }}
              />
            )}
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

/** Ranking horizontal — série única, sem legenda (o título já nomeia). */
export function GraficoBarras({
  titulo,
  dados,
  chaveNome = 'name',
  chaveValor = 'faturamento',
  cor = S1,
}: {
  titulo: string;
  dados: any[];
  chaveNome?: string;
  chaveValor?: string;
  cor?: string;
}) {
  const d = [...dados].sort((a, b) => Number(b[chaveValor]) - Number(a[chaveValor]));
  const altura = Math.max(140, d.length * 40);

  return (
    <div className="card">
      <p className="mb-3 text-[15px] font-semibold text-ink-primary">{titulo}</p>
      <div style={{ height: altura }} className="w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={d} layout="vertical" margin={{ top: 0, right: 46, bottom: 0, left: 0 }}>
            <CartesianGrid strokeDasharray="3 3" horizontal={false} />
            <XAxis type="number" tickFormatter={eixoY} tickLine={false} axisLine={false} />
            <YAxis
              type="category"
              dataKey={chaveNome}
              width={112}
              tickLine={false}
              axisLine={false}
              tick={{ fontSize: 11 }}
            />
            <Tooltip content={<TooltipBox />} cursor={{ fill: '#ffffff0d' }} />
            <Bar dataKey={chaveValor} name={titulo} radius={[0, 4, 4, 0]} barSize={16}>
              {d.map((_: unknown, i: number) => (
                <Cell key={i} fill={cor} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
