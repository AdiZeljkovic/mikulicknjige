'use client';

import { createContext, startTransition, useCallback, useContext, useEffect, useMemo, useState } from 'react';

/**
 * Korpa živi u pregledniku (localStorage). Čuva samo ID, količinu i podatke
 * za prikaz; cijene i dostavu uvijek računa server (/api/korpa, /api/orders).
 */

export type StavkaKorpe = {
  id: number;
  qty: number;
  title: string;
  author: string;
  image: string;
};

type Korpa = {
  stavke: StavkaKorpe[];
  brojKnjiga: number;
  spremna: boolean;
  dodaj: (s: Omit<StavkaKorpe, 'qty'>, qty?: number) => void;
  postaviKolicinu: (id: number, qty: number) => void;
  ukloni: (id: number) => void;
  isprazni: () => void;
};

export const MAX_KOMADA = 20;
const KLJUC = 'artrabic-korpa-v1';

const KorpaContext = createContext<Korpa | null>(null);

function ucitaj(): StavkaKorpe[] {
  try {
    const raw = JSON.parse(localStorage.getItem(KLJUC) || '[]');
    if (!Array.isArray(raw)) return [];
    return raw.filter(
      (s): s is StavkaKorpe =>
        Number.isInteger(s?.id) && s.id > 0 && Number.isInteger(s?.qty) && s.qty > 0 && typeof s?.title === 'string'
    ).map(s => ({ ...s, qty: Math.min(MAX_KOMADA, s.qty) }));
  } catch {
    return [];
  }
}

export function KorpaProvider({ children }: { children: React.ReactNode }) {
  const [stavke, setStavke] = useState<StavkaKorpe[]>([]);
  const [spremna, setSpremna] = useState(false);

  useEffect(() => {
    // localStorage postoji samo u pregledniku — čita se poslije hidratacije.
    startTransition(() => {
      setStavke(ucitaj());
      setSpremna(true);
    });
    // Druga kartica istog preglednika mijenja korpu — uskladi se.
    const onStorage = (e: StorageEvent) => {
      if (e.key === KLJUC) setStavke(ucitaj());
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  const sacuvaj = useCallback((fn: (s: StavkaKorpe[]) => StavkaKorpe[]) => {
    setStavke(prev => {
      const next = fn(prev);
      try {
        localStorage.setItem(KLJUC, JSON.stringify(next));
      } catch {
        // Privatni način rada ili pun storage — korpa radi do zatvaranja kartice.
      }
      return next;
    });
  }, []);

  const dodaj = useCallback<Korpa['dodaj']>((s, qty = 1) => {
    sacuvaj(prev => {
      const postoji = prev.find(p => p.id === s.id);
      if (postoji) {
        return prev.map(p => (p.id === s.id ? { ...p, ...s, qty: Math.min(MAX_KOMADA, p.qty + qty) } : p));
      }
      return [...prev, { ...s, qty: Math.min(MAX_KOMADA, qty) }];
    });
  }, [sacuvaj]);

  const postaviKolicinu = useCallback((id: number, qty: number) => {
    sacuvaj(prev =>
      qty <= 0 ? prev.filter(p => p.id !== id) : prev.map(p => (p.id === id ? { ...p, qty: Math.min(MAX_KOMADA, qty) } : p))
    );
  }, [sacuvaj]);

  const ukloni = useCallback((id: number) => sacuvaj(prev => prev.filter(p => p.id !== id)), [sacuvaj]);
  const isprazni = useCallback(() => sacuvaj(() => []), [sacuvaj]);

  const value = useMemo<Korpa>(() => ({
    stavke,
    brojKnjiga: stavke.reduce((n, s) => n + s.qty, 0),
    spremna,
    dodaj,
    postaviKolicinu,
    ukloni,
    isprazni,
  }), [stavke, spremna, dodaj, postaviKolicinu, ukloni, isprazni]);

  return <KorpaContext.Provider value={value}>{children}</KorpaContext.Provider>;
}

export function useKorpa(): Korpa {
  const k = useContext(KorpaContext);
  if (!k) throw new Error('useKorpa izvan KorpaProvider-a');
  return k;
}
