'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Check, Minus, Plus, ShoppingBag } from 'lucide-react';
import { MAX_KOMADA, useKorpa } from './KorpaProvider';

type Knjiga = { id: string; title: string; author: string; image: string };

export function primjerak(n: number): string {
  const d = n % 10, s = n % 100;
  if (d === 1 && s !== 11) return 'primjerak';
  if (d >= 2 && d <= 4 && (s < 12 || s > 14)) return 'primjerka';
  return 'primjeraka';
}

/** Puna verzija za stranicu knjige: količina + „Dodaj u korpu". */
export default function DodajUKorpu({ book }: { book: Knjiga }) {
  const { dodaj, stavke } = useKorpa();
  const [qty, setQty] = useState(1);
  const [dodano, setDodano] = useState(false);
  const uKorpi = stavke.find(s => s.id === Number(book.id))?.qty ?? 0;

  const onDodaj = () => {
    dodaj({ id: Number(book.id), title: book.title, author: book.author, image: book.image }, qty);
    setDodano(true);
    setQty(1);
  };

  return (
    <div className="mt-6">
      <div className="flex flex-col sm:flex-row gap-3 sm:items-stretch">
        <div className="flex items-stretch border border-border-fine h-14 w-full sm:w-auto" role="group" aria-label="Količina">
          <button
            type="button"
            onClick={() => setQty(q => Math.max(1, q - 1))}
            disabled={qty <= 1}
            className="w-14 flex items-center justify-center text-graphite hover:text-brand-red disabled:opacity-30 transition-colors"
            aria-label="Smanji količinu"
          >
            <Minus className="w-4 h-4" />
          </button>
          <span className="flex-1 sm:w-12 flex items-center justify-center font-serif text-lg text-graphite tabular-nums" aria-live="polite">
            {qty}
          </span>
          <button
            type="button"
            onClick={() => setQty(q => Math.min(MAX_KOMADA, q + 1))}
            disabled={qty >= MAX_KOMADA}
            className="w-14 flex items-center justify-center text-graphite hover:text-brand-red disabled:opacity-30 transition-colors"
            aria-label="Povećaj količinu"
          >
            <Plus className="w-4 h-4" />
          </button>
        </div>
        <button
          type="button"
          onClick={onDodaj}
          className="h-14 flex-1 sm:flex-none inline-flex items-center justify-center gap-3 px-10 text-xs font-bold tracking-widest uppercase transition-colors bg-brand-red text-white hover:bg-white hover:text-brand-red border border-brand-red"
        >
          <ShoppingBag className="w-4 h-4" />
          Dodaj u korpu
        </button>
      </div>

      {(dodano || uKorpi > 0) && (
        <p className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted" role="status">
          <span className="inline-flex items-center gap-1.5 text-graphite">
            <Check className="w-4 h-4 text-brand-red" />
            U korpi: {uKorpi} {primjerak(uKorpi)}
          </span>
          <Link href="/korpa" className="font-bold text-xs tracking-widest uppercase text-brand-red hover:underline">
            Pogledaj korpu
          </Link>
        </p>
      )}
    </div>
  );
}

/** Kratka verzija za katalog i naslovnicu: jedan klik dodaje jedan primjerak. */
export function DodajUKorpuKratko({ book, className = '' }: { book: Knjiga; className?: string }) {
  const { dodaj } = useKorpa();
  const [dodano, setDodano] = useState(false);

  return (
    <button
      type="button"
      onClick={() => {
        dodaj({ id: Number(book.id), title: book.title, author: book.author, image: book.image }, 1);
        setDodano(true);
        window.setTimeout(() => setDodano(false), 1800);
      }}
      className={className}
      aria-label={`Dodaj u korpu: ${book.title}`}
    >
      {dodano ? 'Dodano' : 'U korpu'}
    </button>
  );
}
