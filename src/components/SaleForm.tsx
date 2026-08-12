'use client';

import { useMemo, useState } from 'react';
import { brl, hojeSP } from '@/lib/format';

export type KitOpt = { id: string; name: string; cost: number; price: number };

const FRETE = 30;

export default function SaleForm({
  kits,
  aoSalvar,
  atendentes,
}: {
  kits: KitOpt[];
  aoSalvar: () => void;
  atendentes?: { id: number; name: string }[];
}) {
  const [aberto, setAberto] = useState(false);
  const [kitId, setKitId] = useState(kits[0]?.id ?? '');
  const [customerName, setCustomerName] = useState('');
  const [phone, setPhone] = useState('');
  const [city, setCity] = useState('');
  const [uf, setUf] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('pix');
  const [status, setStatus] = useState('confirmada');
  const [precoCustom, setPrecoCustom] = useState('');
  const [saleDate, setSaleDate] = useState(hojeSP());
  const [userId, setUserId] = useState('');
  const [notes, setNotes] = useState('');
  const [erro, setErro] = useState<string | null>(null);
  const [ok, setOk] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState(false);

  const kit = useMemo(() => kits.find((k) => k.id === kitId), [kits, kitId]);
  const preco = precoCustom !== '' ? Number(precoCustom) : (kit?.price ?? 0);
  const lucro = preco - (kit?.cost ?? 0) - FRETE;
  const margem = preco ? (lucro / preco) * 100 : 0;

  function limpar() {
    setCustomerName('');
    setPhone('');
    setCity('');
    setUf('');
    setPrecoCustom('');
    setNotes('');
    setStatus('confirmada');
  }

  async function enviar(e: React.FormEvent) {
    e.preventDefault();
    setOcupado(true);
    setErro(null);
    setOk(null);
    try {
      const r = await fetch('/api/sales', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          kitId,
          customerName,
          phone,
          city,
          state: uf,
          paymentMethod,
          status,
          saleDate,
          notes,
          price: precoCustom === '' ? undefined : Number(precoCustom),
          userId: userId || undefined,
        }),
      });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error || 'Não consegui salvar');
      setOk(`Venda registrada · lucro ${brl(j.lucro)}`);
      limpar();
      aoSalvar();
    } catch (e) {
      setErro(e instanceof Error ? e.message : 'Erro');
    } finally {
      setOcupado(false);
    }
  }

  if (!aberto) {
    return (
      <button onClick={() => setAberto(true)} className="btn-primary w-full">
        + Registrar venda
      </button>
    );
  }

  return (
    <form onSubmit={enviar} className="card space-y-3.5">
      <div className="flex items-center justify-between">
        <h3 className="text-[16px] font-semibold text-ink-primary">Nova venda</h3>
        <button type="button" onClick={() => setAberto(false)} className="chip">
          Fechar
        </button>
      </div>

      <div>
        <label className="label">Kit vendido</label>
        <select className="input" value={kitId} onChange={(e) => setKitId(e.target.value)}>
          {kits.map((k) => (
            <option key={k.id} value={k.id}>
              {k.name} — {brl(k.price)}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label className="label">Nome do cliente</label>
        <input className="input" value={customerName} onChange={(e) => setCustomerName(e.target.value)} placeholder="Maria Silva" />
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="label">WhatsApp</label>
          <input className="input" inputMode="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="(11) 99999-0000" />
        </div>
        <div>
          <label className="label">Data da venda</label>
          <input type="date" className="input" value={saleDate} onChange={(e) => setSaleDate(e.target.value)} />
        </div>
      </div>

      <div className="grid grid-cols-3 gap-3">
        <div className="col-span-2">
          <label className="label">Cidade</label>
          <input className="input" value={city} onChange={(e) => setCity(e.target.value)} placeholder="São Paulo" />
        </div>
        <div>
          <label className="label">UF</label>
          <input className="input uppercase" maxLength={2} value={uf} onChange={(e) => setUf(e.target.value.toUpperCase())} placeholder="SP" />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="label">Pagamento</label>
          <select className="input" value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value)}>
            <option value="pix">Pix</option>
            <option value="cartao">Cartão</option>
            <option value="boleto">Boleto</option>
            <option value="cod">Pagamento na entrega</option>
          </select>
        </div>
        <div>
          <label className="label">Situação</label>
          <select className="input" value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="confirmada">Confirmada</option>
            <option value="pendente">Pendente</option>
            <option value="cancelada">Cancelada</option>
          </select>
        </div>
      </div>

      <div>
        <label className="label">
          Valor cobrado <span className="font-normal text-ink-muted">— deixe vazio para usar o preço do kit</span>
        </label>
        <input
          className="input tnum"
          inputMode="decimal"
          value={precoCustom}
          onChange={(e) => setPrecoCustom(e.target.value)}
          placeholder={kit ? String(kit.price) : ''}
        />
      </div>

      {atendentes && atendentes.length > 0 && (
        <div>
          <label className="label">Atendente</label>
          <select className="input" value={userId} onChange={(e) => setUserId(e.target.value)}>
            <option value="">— eu mesmo —</option>
            {atendentes.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name}
              </option>
            ))}
          </select>
        </div>
      )}

      <div>
        <label className="label">Observação</label>
        <input className="input" value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="opcional" />
      </div>

      <div className="tnum grid grid-cols-3 gap-2 rounded-xl border border-line bg-surface-2 px-3 py-2.5 text-center">
        <div>
          <p className="text-[11px] uppercase text-ink-muted">Custo + frete</p>
          <p className="text-[15px] font-semibold text-ink-secondary">{brl((kit?.cost ?? 0) + FRETE)}</p>
        </div>
        <div>
          <p className="text-[11px] uppercase text-ink-muted">Lucro</p>
          <p className="text-[15px] font-bold" style={{ color: lucro >= 0 ? 'var(--good)' : 'var(--bad)' }}>
            {brl(lucro)}
          </p>
        </div>
        <div>
          <p className="text-[11px] uppercase text-ink-muted">Margem</p>
          <p className="text-[15px] font-semibold text-ink-secondary">{margem.toFixed(1)}%</p>
        </div>
      </div>

      {erro && <p className="rounded-xl border border-bad/40 bg-bad/10 px-3 py-2 text-[13px] text-ink-secondary">{erro}</p>}
      {ok && <p className="rounded-xl border border-good/40 bg-good/10 px-3 py-2 text-[13px] text-ink-secondary">{ok}</p>}

      <button className="btn-primary w-full" disabled={ocupado}>
        {ocupado ? 'Salvando…' : 'Salvar venda'}
      </button>
    </form>
  );
}
