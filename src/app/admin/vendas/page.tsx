import { redirect } from 'next/navigation';
import { getSession } from '@/lib/auth';
import { sql } from '@/lib/db';
import { KITS } from '@/lib/kits';
import AdminVendas from '@/components/AdminVendas';

export const dynamic = 'force-dynamic';

export default async function Page() {
  const s = await getSession();
  if (!s) redirect('/login');
  if (s.role !== 'admin') redirect('/dashboard');

  let kits = KITS.map((k) => ({ id: k.id, name: k.name, cost: k.cost, price: k.price }));
  let atendentes: { id: number; name: string }[] = [];

  try {
    const rows = (await sql`SELECT id, name, cost::float8 AS cost, price::float8 AS price
                            FROM kits WHERE active = TRUE ORDER BY sort`) as never as typeof kits;
    if (rows.length) kits = rows;
    atendentes = (await sql`SELECT id, name FROM users WHERE role = 'atendente' AND active = TRUE
                            ORDER BY name`) as never as typeof atendentes;
  } catch {
    /* banco ainda não instalado */
  }

  return <AdminVendas nome={s.name} kits={kits} atendentes={atendentes} />;
}
