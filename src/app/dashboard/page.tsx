import { redirect } from 'next/navigation';
import { getSession } from '@/lib/auth';
import { sql } from '@/lib/db';
import { KITS } from '@/lib/kits';
import AtendenteView from '@/components/AtendenteView';

export const dynamic = 'force-dynamic';

export default async function DashboardPage() {
  const s = await getSession();
  if (!s) redirect('/login');
  if (s.role === 'admin') redirect('/admin');

  let kits = KITS.map((k) => ({ id: k.id, name: k.name, cost: k.cost, price: k.price }));
  try {
    const rows = (await sql`
      SELECT id, name, cost::float8 AS cost, price::float8 AS price
      FROM kits WHERE active = TRUE ORDER BY sort
    `) as never as typeof kits;
    if (rows.length) kits = rows;
  } catch {
    // banco ainda não instalado — usa o catálogo embutido
  }

  return <AtendenteView nome={s.name} kits={kits} />;
}
