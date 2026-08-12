'use client';

import { diasAtras, hojeSP } from '@/lib/format';

export type Periodo = { from: string; to: string; label: string };

/** Calculado a cada chamada — assim a virada do dia não deixa o filtro velho. */
export function periodos(): Periodo[] {
  return [
    { label: 'Hoje', from: hojeSP(), to: hojeSP() },
    { label: 'Ontem', from: diasAtras(1), to: diasAtras(1) },
    { label: '7 dias', from: diasAtras(6), to: hojeSP() },
    { label: '30 dias', from: diasAtras(29), to: hojeSP() },
  ];
}

export default function PeriodPicker({
  valor,
  onChange,
}: {
  valor: Periodo;
  onChange: (p: Periodo) => void;
}) {
  return (
    <div className="flex gap-2 overflow-x-auto pb-1">
      {periodos().map((p) => (
        <button
          key={p.label}
          onClick={() => onChange(p)}
          className={`chip shrink-0 ${valor.label === p.label ? 'chip-on' : ''}`}
        >
          {p.label}
        </button>
      ))}
    </div>
  );
}
