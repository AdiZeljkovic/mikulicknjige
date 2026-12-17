'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import type { Postavke } from '@/lib/postavke';

const inputClass =
  'w-full px-3 py-2 border border-gray-300 focus:border-brand-red focus:outline-none text-graphite';
const labelClass = 'block text-xs font-bold tracking-widest uppercase text-gray-600';

const ZONE = [
  { n: 1, naziv: 'Evropa', opis: 'I zona BH Pošte — sve evropske države, Turska, Izrael, Rusija' },
  { n: 2, naziv: 'SAD i Kanada', opis: 'II zona BH Pošte' },
  { n: 3, naziv: 'Ostatak svijeta', opis: 'III zona BH Pošte' },
] as const;

async function snimi(data: Record<string, unknown>) {
  const res = await fetch('/api/postavke', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  const d = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(d.error || 'Greška pri snimanju');
}

export default function PostavkeForm({ postavke }: { postavke: Postavke }) {
  const router = useRouter();
  const [prodaja, setProdaja] = useState(postavke.prodajaUkljucena);
  const [prekidacRadi, setPrekidacRadi] = useState(false);
  const [prekidacGreska, setPrekidacGreska] = useState('');
  const [snima, setSnima] = useState(false);
  const [poruka, setPoruka] = useState<{ ok: boolean; tekst: string } | null>(null);

  const prebaci = async () => {
    const novo = !prodaja;
    if (!novo && !window.confirm('Isključiti web prodaju? Dugmad za kupovinu i korpa nestaju sa stranice.')) return;
    setPrekidacRadi(true);
    setPrekidacGreska('');
    try {
      await snimi({ prodajaUkljucena: novo });
      setProdaja(novo);
      router.refresh();
    } catch (e) {
      setPrekidacGreska((e as Error).message);
    } finally {
      setPrekidacRadi(false);
    }
  };

  const onDostava = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const data: Record<string, string> = {};
    for (const [k, v] of f.entries()) data[k] = String(v);
    setSnima(true);
    setPoruka(null);
    try {
      await snimi(data);
      setPoruka({ ok: true, tekst: 'Cijene dostave su snimljene.' });
      router.refresh();
    } catch (err) {
      setPoruka({ ok: false, tekst: (err as Error).message });
    } finally {
      setSnima(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* Prekidač web prodaje */}
      <section className="bg-white border border-gray-200 rounded-lg p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6">
          <div>
            <h2 className="font-semibold text-graphite mb-1">Web prodaja</h2>
            <p className={`text-sm font-medium ${prodaja ? 'text-green-700' : 'text-gray-500'}`}>
              {prodaja ? 'Uključena — kupci mogu naručivati preko stranice.' : 'Isključena — cijene se vide, ali nema korpe ni naručivanja.'}
            </p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={prodaja}
            aria-label="Web prodaja"
            onClick={prebaci}
            disabled={prekidacRadi}
            className={`relative inline-flex h-9 w-16 flex-shrink-0 items-center rounded-full transition-colors disabled:opacity-60 ${prodaja ? 'bg-green-600' : 'bg-gray-300'}`}
          >
            <span className={`inline-block h-7 w-7 rounded-full bg-white shadow transition-transform ${prodaja ? 'translate-x-8' : 'translate-x-1'}`} />
          </button>
        </div>
        {prekidacGreska && <p className="mt-4 text-sm text-red-600">{prekidacGreska}</p>}
      </section>

      {/* Dostava */}
      <form onSubmit={onDostava} className="bg-white border border-gray-200 rounded-lg p-6 space-y-8">
        <div>
          <h2 className="font-semibold text-graphite mb-1">Dostava BH Poštom</h2>
          <p className="text-sm text-gray-500">Iznos se dodaje na narudžbu. Za BiH je fiksan, za inostranstvo prva knjiga + svaka sljedeća.</p>
        </div>

        <div className="max-w-xs space-y-1">
          <label htmlFor="dostavaBihKm" className={labelClass}>Bosna i Hercegovina (KM)</label>
          <input id="dostavaBihKm" name="dostavaBihKm" type="number" step="0.01" min="0" required defaultValue={postavke.dostavaBihKm.toFixed(2)} className={inputClass} />
          <p className="text-xs text-gray-500">Fiksno po narudžbi, bez obzira na broj knjiga.</p>
        </div>

        <div className="space-y-6">
          <h3 className="text-sm font-semibold text-graphite">Inostranstvo (€)</h3>
          {ZONE.map(z => (
            <div key={z.n} className="grid grid-cols-1 sm:grid-cols-[1fr_9rem_9rem] gap-4 sm:items-end border-t border-gray-100 pt-4">
              <div>
                <p className="font-medium text-graphite text-sm">{z.naziv}</p>
                <p className="text-xs text-gray-500">{z.opis}</p>
              </div>
              <div className="space-y-1">
                <label htmlFor={`zona${z.n}PrvaEur`} className={labelClass}>Prva knjiga</label>
                <input id={`zona${z.n}PrvaEur`} name={`zona${z.n}PrvaEur`} type="number" step="0.01" min="0" required defaultValue={postavke[`zona${z.n}PrvaEur`].toFixed(2)} className={inputClass} />
              </div>
              <div className="space-y-1">
                <label htmlFor={`zona${z.n}SljedecaEur`} className={labelClass}>Svaka sljedeća</label>
                <input id={`zona${z.n}SljedecaEur`} name={`zona${z.n}SljedecaEur`} type="number" step="0.01" min="0" required defaultValue={postavke[`zona${z.n}SljedecaEur`].toFixed(2)} className={inputClass} />
              </div>
            </div>
          ))}
          <p className="text-xs text-gray-500">
            Početni iznosi su izračunati iz cjenovnika BH Pošte (preporučena tiskovina do 1 kg za jednu knjigu, paket za više knjiga),
            uz pretpostavku da knjiga teži oko 1 kg. Za teže monografije povećajte iznose.
          </p>
        </div>

        <div className="flex items-center gap-4">
          <button
            type="submit"
            disabled={snima}
            className="px-6 py-2.5 bg-brand-red text-white text-sm font-medium hover:bg-brand-dark transition-colors disabled:opacity-70"
          >
            {snima ? 'Snimanje...' : 'Snimi cijene dostave'}
          </button>
          {poruka && <span className={`text-sm ${poruka.ok ? 'text-green-700' : 'text-red-600'}`}>{poruka.tekst}</span>}
        </div>
      </form>
    </div>
  );
}
