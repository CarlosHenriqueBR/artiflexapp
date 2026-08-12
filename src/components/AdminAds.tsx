'use client';

import { useState } from 'react';
import Shell from './Shell';
import { ABAS_ADMIN } from './AdminView';
import { Secao, Vazio } from './ui';
import { useLive } from '@/lib/useLive';
import { brl, dataLonga, diasAtras, hojeSP } from '@/lib/format';

type Gasto = { id: number; spend_date: string; amount: number; source: string };
type Dia = { data: string; vendas: number; faturamento: number; lucro: number; ads: number };

export default function AdminAds({ nome }: { nome: string }) {
  const from = diasAtras(29);
  const to = hojeSP();

  const gastos = useLive<{ adSpend: Gasto[] }>(`/api/adspend?from=${from}&to=${to}`, 15000);
  const stats = useLive<{ byDay: Dia[] }>(`/api/stats?from=${from}&to=${to}`, 15000);

  const [date, setDate] = useState(hojeSP());
  const [amount, setAmount] = useState('');
  const [source, setSource] = useState('facebook');
  const [ocupado, setOcupado] = useState(false);

  async function salvar(e: React.FormEvent) {
    e.preventDefault();
    setOcupado(true);
    try {
      await fetch('/api/adspend', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ date, amount: Number(amount), source }),
      });
      setAmount('');
      gastos.recarregar();
      stats.recarregar();
    } finally {
      setOcupado(false);
    }
  }

  async function excluir(id: number) {
    await fetch(`/api/adspend?id=${id}`, { method: 'DELETE' });
    gastos.recarregar();
    stats.recarregar();
  }

  const porDia = new Map((stats.data?.byDay ?? []).map((d) => [d.data, d]));

  return (
    <Shell nome={nome} papel="admin" abas={ABAS_ADMIN}>
      <form onSubmit={salvar} className="card space-y-3.5">
        <h3 className="text-[16px] font-semibold text-ink-primary">Lançar gasto de anúncios</h3>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="label">Dia</label>
            <input type="date" className="input" value={date} onChange={(e) => setDate(e.target.value)} />
          </div>
          <div>
            <label className="label">Valor gasto</label>
            <input
              className="input tnum"
              inputMode="decimal"
              placeholder="0,00"
              value={amount}
              onChange={(e) => setAmount(e.target.value.replace(',', '.'))}
            />
          </div>
        </div>
        <div>
          <label className="label">Origem</label>
          <select className="input" value={source} onChange={(e) => setSource(e.target.value)}>
            <option value="facebook">Facebook / Meta Ads</option>
            <option value="google">Google Ads</option>
            <option value="tiktok">TikTok Ads</option>
            <option value="outro">Outro</option>
          </select>
        </div>
        <button className="btn-primary w-full" disabled={ocupado || !amount}>
          {ocupado ? 'Salvando…' : 'Salvar gasto do dia'}
        </button>
        <p className="text-[12px] text-ink-muted">
          Lançar de novo no mesmo dia substitui o valor anterior — não duplica.
        </p>
      </form>

      <Secao titulo="Últimos 30 dias">
        {gastos.data?.adSpend?.length ? (
          <div className="card overflow-x-auto !p-0">
            <table className="w-full text-left text-[13px]">
              <thead>
                <tr className="border-b border-line text-[11px] uppercase tracking-wide text-ink-muted">
                  <th className="px-3 py-2.5">Dia</th>
                  <th className="px-3 py-2.5 text-right">Anúncios</th>
                  <th className="px-3 py-2.5 text-right">Faturamento</th>
                  <th className="px-3 py-2.5 text-right">Lucro</th>
                  <th className="px-3 py-2.5 text-right">ROAS</th>
                  <th className="px-3 py-2.5" />
                </tr>
              </thead>
              <tbody className="tnum">
                {gastos.data.adSpend.map((g) => {
                  const d = porDia.get(g.spend_date);
                  const roas = g.amount ? (d?.faturamento ?? 0) / g.amount : 0;
                  return (
                    <tr key={g.id} className="border-b border-line/60 last:border-0">
                      <td className="px-3 py-2.5 text-ink-primary">{dataLonga(g.spend_date)}</td>
                      <td className="px-3 py-2.5 text-right" style={{ color: 'var(--series-2)' }}>
                        {brl(g.amount)}
                      </td>
                      <td className="px-3 py-2.5 text-right text-ink-secondary">{brl(d?.faturamento ?? 0)}</td>
                      <td
                        className="px-3 py-2.5 text-right font-semibold"
                        style={{ color: (d?.lucro ?? 0) >= 0 ? 'var(--good)' : 'var(--bad)' }}
                      >
                        {brl(d?.lucro ?? 0)}
                      </td>
                      <td className="px-3 py-2.5 text-right text-ink-secondary">
                        {roas ? `${roas.toFixed(2)}x` : '—'}
                      </td>
                      <td className="px-3 py-2.5 text-right">
                        <button onClick={() => excluir(g.id)} className="text-[12px] text-ink-muted hover:text-bad">
                          excluir
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <Vazio texto={gastos.carregando ? 'Carregando…' : 'Nenhum gasto lançado ainda.'} />
        )}
      </Secao>
    </Shell>
  );
}
