'use client';

import { brl } from '@/lib/format';

export function StatTile({
  rotulo,
  valor,
  detalhe,
  cor = 'var(--text-primary)',
  destaque = false,
}: {
  rotulo: string;
  valor: string;
  detalhe?: string;
  cor?: string;
  destaque?: boolean;
}) {
  return (
    <div className={`card ${destaque ? 'border-series-1/40 bg-series-1/[0.07]' : ''}`}>
      <p className="text-[12px] font-medium uppercase tracking-wide text-ink-muted">{rotulo}</p>
      <p className="tnum mt-1.5 text-[26px] font-bold leading-none" style={{ color: cor }}>
        {valor}
      </p>
      {detalhe && <p className="tnum mt-1.5 text-[12px] text-ink-secondary">{detalhe}</p>}
    </div>
  );
}

export function Dinheiro({ v, positivo }: { v: number; positivo?: boolean }) {
  const cor = positivo === undefined ? undefined : v >= 0 ? 'var(--good)' : 'var(--bad)';
  return (
    <span className="tnum" style={{ color: cor }}>
      {brl(v)}
    </span>
  );
}

export function Vazio({ texto }: { texto: string }) {
  return (
    <div className="rounded-2xl border border-dashed border-line px-4 py-10 text-center text-[14px] text-ink-muted">
      {texto}
    </div>
  );
}

export function Secao({ titulo, acao, children }: { titulo: string; acao?: React.ReactNode; children: React.ReactNode }) {
  return (
    <section className="space-y-3">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-[16px] font-semibold text-ink-primary">{titulo}</h2>
        {acao}
      </div>
      {children}
    </section>
  );
}
