import { redirect } from 'next/navigation';
import { getSession } from '@/lib/auth';
import AdminAds from '@/components/AdminAds';

export const dynamic = 'force-dynamic';

export default async function Page() {
  const s = await getSession();
  if (!s) redirect('/login');
  if (s.role !== 'admin') redirect('/dashboard');
  return <AdminAds nome={s.name} />;
}
