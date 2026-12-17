'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { ArrowLeft, CheckCircle2, ChevronDown, Minus, Plus, X } from 'lucide-react';
import { MAX_KOMADA, useKorpa } from './KorpaProvider';
import { BIH, DRUGA_DRZAVA, DRZAVE } from '@/lib/dostava';
import { formatMoney } from '@/lib/format';

type Obracun = {
  currency: 'BAM' | 'EUR';
  items: { bookId: number; quantity: number; unitPrice: number; lineTotal: number }[];
  unavailable: number[];
  brojKnjiga: number;
  subtotal: number;
  deliveryFee: number;
  total: number;
};

type Uspjeh = { id: number; email: string; currency: 'BAM' | 'EUR'; total: number };

const inputClass =
  'w-full px-4 py-3 bg-paper border border-border-fine focus:border-brand-red focus:outline-none transition-colors';
const labelClass = 'block text-xs font-bold tracking-widest uppercase text-muted';

export default function KorpaContent() {
  const { stavke, spremna, postaviKolicinu, ukloni, isprazni } = useKorpa();
  const [country, setCountry] = useState(BIH);
  const [countryOther, setCountryOther] = useState('');
  const [obracun, setObracun] = useState<Obracun | null>(null);
  // Ključ zadnjeg završenog obračuna; dok se ne poklopi s trenutnim, obračun je u toku.
  const [gotovZa, setGotovZa] = useState('');
  const [uklonjeno, setUklonjeno] = useState<string[]>([]);
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [uspjeh, setUspjeh] = useState<Uspjeh | null>(null);
  const zahtjev = useRef(0);

  const kljucKorpe = stavke.map(s => `${s.id}:${s.qty}`).join(',');
  const kljuc = `${kljucKorpe}|${country}|${countryOther}`;
  const racuna = stavke.length > 0 && gotovZa !== kljuc;

  // Obračun sa servera pri svakoj promjeni korpe ili države.
  useEffect(() => {
    // Prazna korpa se prikazuje bez obračuna — nema šta računati.
    if (!spremna || uspjeh || stavke.length === 0) return;
    const broj = ++zahtjev.current;
    const t = window.setTimeout(async () => {
      try {
        const res = await fetch('/api/korpa', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ items: stavke.map(s => ({ id: s.id, qty: s.qty })), country, countryOther }),
        });
        const d = await res.json().catch(() => ({}));
        if (broj !== zahtjev.current) return;
        if (!res.ok) {
          setError(d.error || 'Obračun trenutno nije dostupan. Pokušajte ponovo.');
          return;
        }
        setError('');
        const o = d as Obracun;
        if (o.unavailable.length > 0) {
          // Knjiga je u međuvremenu obrisana ili više nije na stanju.
          setUklonjeno(stavke.filter(s => o.unavailable.includes(s.id)).map(s => s.title));
          o.unavailable.forEach(id => ukloni(id));
        }
        setObracun(o);
      } catch {
        if (broj === zahtjev.current) setError('Obračun trenutno nije dostupan. Provjerite internet vezu.');
      } finally {
        if (broj === zahtjev.current) setGotovZa(kljuc);
      }
    }, 250);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [spremna, kljuc, uspjeh]);

  const currency = obracun?.currency ?? (country === BIH ? 'BAM' : 'EUR');
  const m = (n: number) => formatMoney(n, currency);
  const cijenaStavke = (id: number) => obracun?.items.find(i => i.bookId === id);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsSubmitting(true);
    setError('');

    const f = new FormData(e.currentTarget);
    const data = {
      items: stavke.map(s => ({ id: s.id, qty: s.qty })),
      country,
      countryOther,
      firstName: f.get('firstName'),
      lastName: f.get('lastName'),
      email: f.get('email'),
      phone: f.get('phone'),
      address: f.get('address'),
      city: f.get('city'),
      zip: f.get('zip'),
      note: f.get('note'),
    };

    try {
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      const d = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(d.error || 'Došlo je do greške. Molimo pokušajte ponovo.');
        if (Array.isArray(d.unavailable)) (d.unavailable as number[]).forEach(id => ukloni(id));
        return;
      }
      setUspjeh(d as Uspjeh);
      isprazni();
      window.scrollTo({ top: 0 });
    } catch {
      setError('Došlo je do greške. Molimo pokušajte ponovo.');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (uspjeh) {
    return (
      <div className="bg-white min-h-screen pt-32 pb-20 px-6">
        <div className="max-w-xl mx-auto text-center">
          <CheckCircle2 className="w-20 h-20 text-brand-red mx-auto mb-8" strokeWidth={1} />
          <h1 className="text-4xl md:text-5xl font-serif text-graphite mb-6">Narudžba je primljena</h1>
          <p className="text-lg text-muted mb-6">
            Hvala vam. Broj vaše narudžbe je <strong className="text-graphite">#{uspjeh.id}</strong>, iznos za uplatu{' '}
            <strong className="text-graphite whitespace-nowrap">{formatMoney(uspjeh.total, uspjeh.currency)}</strong>.
          </p>
          <p className="text-muted mb-12">
            Na adresu <strong className="text-graphite break-all">{uspjeh.email}</strong> poslali smo potvrdu s uputom za uplatu
            {uspjeh.currency === 'EUR' ? ' iz inostranstva (IBAN i SWIFT)' : ''}. Knjige šaljemo BH Poštom čim uplata bude evidentirana.
            Ako e-mail ne stigne za nekoliko minuta, provjerite neželjenu poštu ili nas <Link href="/kontakt" className="text-brand-red hover:underline">kontaktirajte</Link>.
          </p>
          <Link
            href="/knjige"
            className="inline-flex items-center justify-center px-10 py-4 text-xs font-bold tracking-widest uppercase bg-graphite text-white hover:bg-black transition-colors"
          >
            Nazad na katalog
          </Link>
        </div>
      </div>
    );
  }

  const prazna = spremna && stavke.length === 0;

  return (
    <div className="bg-white min-h-screen pt-24 pb-20">
      <div className="bg-ivory border-b border-border-fine py-4 px-6 relative z-10 mb-12">
        <div className="max-w-7xl mx-auto flex items-center">
          <Link
            href="/knjige"
            className="group flex items-center gap-2 text-xs font-bold tracking-widest uppercase text-muted hover:text-brand-red transition-colors"
          >
            <ArrowLeft className="w-3 h-3 group-hover:-translate-x-1 transition-transform" />
            Nastavi s kupovinom
          </Link>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        <h1 className="text-3xl md:text-4xl font-serif text-graphite mb-10">Korpa</h1>

        {uklonjeno.length > 0 && (
          <p className="mb-8 text-sm text-graphite bg-ivory border border-border-fine px-4 py-3">
            Iz korpe smo uklonili naslove koji više nisu dostupni: {uklonjeno.join(', ')}.
          </p>
        )}

        {!spremna ? (
          <p className="text-muted">Učitavanje korpe…</p>
        ) : prazna ? (
          <div className="text-center py-20 border border-dashed border-border-fine bg-paper">
            <p className="text-xl text-muted font-serif mb-8">Korpa je prazna.</p>
            <Link
              href="/knjige"
              className="inline-flex items-center justify-center px-10 py-4 text-xs font-bold tracking-widest uppercase bg-graphite text-white hover:bg-black transition-colors"
            >
              Pogledaj katalog
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16">
            <div className="lg:col-span-7 space-y-14">
              {/* Stavke */}
              <ul className="border-t border-border-fine">
                {stavke.map(s => {
                  const c = cijenaStavke(s.id);
                  return (
                    <li key={s.id} className="flex gap-4 sm:gap-6 py-6 border-b border-border-fine">
                      <Link href={`/knjige/${s.id}`} className="w-16 h-24 sm:w-20 sm:h-30 relative flex-shrink-0 border border-border-fine overflow-hidden">
                        <Image src={s.image} alt={s.title} fill sizes="80px" className="object-cover" />
                      </Link>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <Link href={`/knjige/${s.id}`} className="font-serif text-lg text-graphite leading-snug hover:text-brand-red transition-colors">
                              {s.title}
                            </Link>
                            <p className="text-sm text-muted mt-1">{s.author}</p>
                          </div>
                          <button
                            type="button"
                            onClick={() => ukloni(s.id)}
                            className="p-2 -m-2 text-muted hover:text-brand-red transition-colors flex-shrink-0"
                            aria-label={`Ukloni iz korpe: ${s.title}`}
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </div>
                        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                          <div className="flex items-stretch border border-border-fine h-10" role="group" aria-label={`Količina: ${s.title}`}>
                            <button
                              type="button"
                              onClick={() => postaviKolicinu(s.id, s.qty - 1)}
                              className="w-10 flex items-center justify-center text-graphite hover:text-brand-red transition-colors"
                              aria-label="Smanji količinu"
                            >
                              <Minus className="w-3.5 h-3.5" />
                            </button>
                            <span className="w-10 flex items-center justify-center text-graphite tabular-nums">{s.qty}</span>
                            <button
                              type="button"
                              onClick={() => postaviKolicinu(s.id, s.qty + 1)}
                              disabled={s.qty >= MAX_KOMADA}
                              className="w-10 flex items-center justify-center text-graphite hover:text-brand-red disabled:opacity-30 transition-colors"
                              aria-label="Povećaj količinu"
                            >
                              <Plus className="w-3.5 h-3.5" />
                            </button>
                          </div>
                          <p className="text-right">
                            {c && s.qty > 1 && <span className="block text-xs text-muted">{s.qty} × {m(c.unitPrice)}</span>}
                            <span className="font-serif text-lg text-graphite">{c ? m(c.lineTotal) : '—'}</span>
                          </p>
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>

              {/* Podaci za dostavu */}
              <form id="narudzba" onSubmit={handleSubmit} className="space-y-6">
                <h2 className="text-2xl md:text-3xl font-serif text-graphite mb-2">Podaci za dostavu</h2>

                <div className="space-y-2">
                  <label htmlFor="country" className={labelClass}>Država</label>
                  {/* appearance-none: Safari na iPhoneu inače crta sivi sistemski select. */}
                  <div className="relative">
                    <select
                      id="country"
                      value={country}
                      onChange={e => setCountry(e.target.value)}
                      className={`${inputClass} appearance-none pr-10 text-graphite`}
                    >
                      {DRZAVE.map(d => (
                        <option key={d} value={d}>{d}</option>
                      ))}
                    </select>
                    <ChevronDown className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 w-4 h-4 text-muted" />
                  </div>
                </div>

                {country === DRUGA_DRZAVA && (
                  <div className="space-y-2">
                    <label htmlFor="countryOther" className={labelClass}>Naziv države</label>
                    <input
                      required
                      id="countryOther"
                      value={countryOther}
                      onChange={e => setCountryOther(e.target.value)}
                      maxLength={80}
                      className={inputClass}
                    />
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <label htmlFor="firstName" className={labelClass}>Ime</label>
                    <input required type="text" id="firstName" name="firstName" autoComplete="given-name" className={inputClass} />
                  </div>
                  <div className="space-y-2">
                    <label htmlFor="lastName" className={labelClass}>Prezime</label>
                    <input required type="text" id="lastName" name="lastName" autoComplete="family-name" className={inputClass} />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <label htmlFor="email" className={labelClass}>E-mail adresa</label>
                    <input required type="email" id="email" name="email" autoComplete="email" className={inputClass} />
                  </div>
                  <div className="space-y-2">
                    <label htmlFor="phone" className={labelClass}>Broj telefona</label>
                    <input required type="tel" id="phone" name="phone" autoComplete="tel" className={inputClass} />
                  </div>
                </div>

                <div className="space-y-2">
                  <label htmlFor="address" className={labelClass}>Adresa</label>
                  <input required type="text" id="address" name="address" autoComplete="street-address" className={inputClass} />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <label htmlFor="city" className={labelClass}>Grad</label>
                    <input required type="text" id="city" name="city" autoComplete="address-level2" className={inputClass} />
                  </div>
                  <div className="space-y-2">
                    <label htmlFor="zip" className={labelClass}>Poštanski broj</label>
                    <input required type="text" id="zip" name="zip" autoComplete="postal-code" className={inputClass} />
                  </div>
                </div>

                <div className="space-y-2">
                  <label htmlFor="note" className={labelClass}>Napomena (nije obavezno)</label>
                  <textarea id="note" name="note" rows={3} maxLength={1000} className={`${inputClass} resize-none`} />
                </div>
              </form>
            </div>

            {/* Pregled */}
            <div className="lg:col-span-5">
              <div className="bg-ivory p-6 sm:p-8 border border-border-fine lg:sticky lg:top-32">
                <h2 className="text-sm font-bold tracking-widest uppercase text-graphite mb-8">Pregled narudžbe</h2>

                <div className={`space-y-4 text-sm mb-8 transition-opacity ${racuna ? 'opacity-60' : ''}`}>
                  <div className="flex justify-between gap-4 text-muted">
                    <span>Knjige ({obracun?.brojKnjiga ?? stavke.reduce((n, s) => n + s.qty, 0)})</span>
                    <span>{obracun ? m(obracun.subtotal) : '—'}</span>
                  </div>
                  <div className="flex justify-between gap-4 text-muted">
                    <span>Dostava BH Poštom{country !== BIH ? ` (${country === DRUGA_DRZAVA ? countryOther || 'inostranstvo' : country})` : ''}</span>
                    <span>{obracun ? m(obracun.deliveryFee) : '—'}</span>
                  </div>
                </div>

                <div className={`flex justify-between font-serif text-2xl text-graphite pt-6 border-t border-border-fine transition-opacity ${racuna ? 'opacity-60' : ''}`}>
                  <span>Ukupno</span>
                  <span>{obracun ? m(obracun.total) : '—'}</span>
                </div>

                <div className="mt-8 pt-6 border-t border-border-fine text-sm text-muted space-y-2">
                  <p className="text-graphite font-medium">Plaćanje uplatom na račun</p>
                  <p>
                    {currency === 'EUR'
                      ? 'Za inostranstvo su cijene u eurima. Nakon narudžbe na e-mail dobijate podatke za uplatu na devizni račun (IBAN, SWIFT) i tačan iznos.'
                      : 'Nakon narudžbe na e-mail dobijate uputu za uplatu i tačan iznos.'}{' '}
                    Knjige šaljemo čim uplata bude evidentirana.
                  </p>
                  <p>
                    {currency === 'EUR'
                      ? 'Sve troškove banke, uključujući troškove posredničkih banaka, snosi uplatilac.'
                      : 'Troškove banke snosi uplatilac.'}
                  </p>
                </div>

                {error && <p className="mt-6 text-sm text-red-700" role="alert">{error}</p>}

                <button
                  type="submit"
                  form="narudzba"
                  disabled={isSubmitting || racuna || !obracun}
                  className="mt-8 w-full inline-flex items-center justify-center px-10 py-5 text-xs font-bold tracking-widest uppercase transition-all bg-brand-red text-white hover:bg-[#8A1612] disabled:opacity-60"
                >
                  {isSubmitting ? 'Slanje…' : 'Potvrdi narudžbu'}
                </button>
                <p className="text-center text-xs text-muted mt-4">
                  Slanjem narudžbe prihvatate <Link href="/uslovi-kupovine" className="underline hover:text-brand-red">uslove kupovine</Link>.
                </p>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
