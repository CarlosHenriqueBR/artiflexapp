import { redirect } from 'next/navigation';
import { getSession } from '@/lib/auth';
import AdminAtendentes from '@/components/AdminAtendentes';

export const dynamic = 'force-dynamic';

export default async function Page() {
  const s = await getSession();
  if (!s) redirect('/login');
  if (s.role !== 'admin') redirect('/dashboard');
  return <AdminAtendentes nome={s.name} />;
}
