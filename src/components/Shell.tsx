'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';

type Aba = { href: string; label: string };

export default function Shell({
  nome,
  papel,
  abas,
  children,
}: {
  nome: string;
  papel: 'admin' | 'atendente';
  abas: Aba[];
  children: React.ReactNode;
}) {
  const router = useRouter();
  const path = usePathname();

  async function sair() {
    await fetch('/api/auth/logout', { method: 'POST' });
    router.replace('/login');
    router.refresh();
  }

  return (
    <div className="mx-auto min-h-screen w-full max-w-5xl">
      <header className="sticky top-0 z-20 border-b border-line bg-surface-0/90 px-4 pb-2 pt-[max(12px,env(safe-area-inset-top))] backdrop-blur">
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="truncate text-[17px] font-bold leading-tight text-ink-primary">
              ARTICUFLEX
              <span className="ml-2 align-middle text-[11px] font-semibold uppercase tracking-wide text-ink-muted">
                {papel === 'admin' ? 'Administração' : 'Atendente'}
              </span>
            </p>
            <p className="truncate text-[13px] text-ink-secondary">{nome}</p>
          </div>
          <button onClick={sair} className="chip shrink-0">
            Sair
          </button>
        </div>

        {abas.length > 1 && (
          <nav className="mt-2.5 flex gap-2 overflow-x-auto pb-0.5">
            {abas.map((a) => (
              <Link key={a.href} href={a.href} className={`chip shrink-0 ${path === a.href ? 'chip-on' : ''}`}>
                {a.label}
              </Link>
            ))}
          </nav>
        )}
      </header>

      <main className="space-y-5 px-4 py-5">{children}</main>
      <div className="h-8" />
    </div>
  );
}
