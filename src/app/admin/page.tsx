import { redirect } from 'next/navigation';
import { getSession } from '@/lib/auth';
import AdminView from '@/components/AdminView';

export const dynamic = 'force-dynamic';

export default async function AdminPage() {
  const s = await getSession();
  if (!s) redirect('/login');
  if (s.role !== 'admin') redirect('/dashboard');
  return <AdminView nome={s.name} />;
}
