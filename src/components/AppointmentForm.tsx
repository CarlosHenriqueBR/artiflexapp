'use client';

import { useState } from 'react';

export default function AppointmentForm({ aoSalvar }: { aoSalvar: () => void }) {
  const [aberto, setAberto] = useState(false);
  const [customerName, setCustomerName] = useState('');
  const [phone, setPhone] = useState('');
  const [scheduledAt, setScheduledAt] = useState('');
  const [notes, setNotes] = useState('');
  const [erro, setErro] = useState<string | null>(null);
  const [ok, setOk] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState(false);

  async function enviar(e: React.FormEvent) {
    e.preventDefault();
    setOcupado(true);
    setErro(null);
    setOk(null);
    try {
      const r = await fetch('/api/appointments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerName,
          phone,
          notes,
          scheduledAt: scheduledAt ? new Date(scheduledAt).toISOString() : null,
        }),
      });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error || 'Não consegui salvar');
      setOk('Agendamento registrado e notificado.');
      setCustomerName('');
      setPhone('');
      setNotes('');
      aoSalvar();
    } catch (e) {
      setErro(e instanceof Error ? e.message : 'Erro');
    } finally {
      setOcupado(false);
    }
  }

  if (!aberto) {
    return (
      <button onClick={() => setAberto(true)} className="btn-ghost w-full">
        + Registrar agendamento
      </button>
    );
  }

  return (
    <form onSubmit={enviar} className="card space-y-3.5">
      <div className="flex items-center justify-between">
        <h3 className="text-[16px] font-semibold text-ink-primary">Novo agendamento</h3>
        <button type="button" onClick={() => setAberto(false)} className="chip">
          Fechar
        </button>
      </div>

      <div>
        <label className="label">Nome do cliente</label>
        <input className="input" value={customerName} onChange={(e) => setCustomerName(e.target.value)} />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="label">WhatsApp</label>
          <input className="input" inputMode="tel" value={phone} onChange={(e) => setPhone(e.target.value)} />
        </div>
        <div>
          <label className="label">Data e hora</label>
          <input
            type="datetime-local"
            className="input"
            value={scheduledAt}
            onChange={(e) => setScheduledAt(e.target.value)}
          />
        </div>
      </div>
      <div>
        <label className="label">Observação</label>
        <input className="input" value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="opcional" />
      </div>

      {erro && <p className="rounded-xl border border-bad/40 bg-bad/10 px-3 py-2 text-[13px] text-ink-secondary">{erro}</p>}
      {ok && <p className="rounded-xl border border-good/40 bg-good/10 px-3 py-2 text-[13px] text-ink-secondary">{ok}</p>}

      <button className="btn-primary w-full" disabled={ocupado}>
        {ocupado ? 'Salvando…' : 'Salvar agendamento'}
      </button>
    </form>
  );
}
