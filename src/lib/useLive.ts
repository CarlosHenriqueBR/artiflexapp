'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * Busca um endpoint e revalida sozinho: a cada `intervalo`, ao voltar
 * para a aba e quando o celular reconecta. É o que dá a sensação de
 * "tempo real" sem manter conexão aberta (que a Vercel derruba).
 */
export function useLive<T>(url: string | null, intervalo = 8000) {
  const [data, setData] = useState<T | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [carregando, setCarregando] = useState(true);
  const primeira = useRef(true);

  const buscar = useCallback(async () => {
    if (!url) return;
    try {
      const r = await fetch(url, { cache: 'no-store' });
      if (r.status === 401) {
        window.location.href = '/login';
        return;
      }
      const j = await r.json();
      if (!r.ok) throw new Error(j.error || 'Falha ao carregar');
      setData(j);
      setErro(null);
    } catch (e) {
      setErro(e instanceof Error ? e.message : 'Falha de conexão');
    } finally {
      if (primeira.current) {
        primeira.current = false;
        setCarregando(false);
      }
    }
  }, [url]);

  useEffect(() => {
    primeira.current = true;
    setCarregando(true);
    buscar();

    const timer = setInterval(() => {
      if (document.visibilityState === 'visible') buscar();
    }, intervalo);

    const aoVoltar = () => document.visibilityState === 'visible' && buscar();
    document.addEventListener('visibilitychange', aoVoltar);
    window.addEventListener('online', buscar);
    window.addEventListener('focus', buscar);

    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', aoVoltar);
      window.removeEventListener('online', buscar);
      window.removeEventListener('focus', buscar);
    };
  }, [buscar, intervalo]);

  return { data, erro, carregando, recarregar: buscar };
}
