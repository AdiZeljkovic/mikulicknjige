import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { prodajaUkljucena } from '@/lib/postavke';
import JsonLd from '@/components/seo/JsonLd';
import { breadcrumbLd, buildMetadata } from '@/lib/seo';

export const metadata: Metadata = buildMetadata({
  title: 'Uslovi kupovine',
  description:
    'Uslovi kupovine knjiga izdavačke kuće Art Rabic — naručivanje, cijene u KM i eurima, plaćanje uplatom na račun, dostava, reklamacije i povrat.',
  path: '/uslovi-kupovine',
});

// Prekidač prodaje dolazi iz admina.
export const dynamic = 'force-dynamic';

export default async function UsloviKupovinePage() {
  if (!(await prodajaUkljucena())) redirect('/kontakt');
  return (
    <div className="bg-white min-h-screen pt-24">
      <JsonLd
        data={breadcrumbLd([
          { name: 'Početna', path: '/' },
          { name: 'Uslovi kupovine', path: '/uslovi-kupovine' },
        ])}
      />
      <section className="bg-[url('/hero-kontakt.webp')] bg-cover bg-center py-14 sm:py-20 md:py-28 text-center px-4 sm:px-6 relative overflow-hidden">
        <div className="max-w-3xl mx-auto relative z-10">
          <div className="w-16 h-1 bg-brand-red mx-auto mb-8"></div>
          <h1 className="text-3xl sm:text-4xl md:text-5xl font-serif text-graphite mb-6">Uslovi kupovine</h1>
          <p className="text-lg text-graphite/70 font-light">Molimo pročitajte uslove prije kupovine.</p>
        </div>
      </section>

      <section className="max-w-3xl mx-auto px-6 py-16 md:py-24 space-y-10">

        <div>
          <h2 className="font-serif text-2xl text-graphite mb-4">1. Opće odredbe</h2>
          <p className="text-muted leading-relaxed">
            Ovi uslovi kupovine primjenjuju se na sve narudžbe knjiga i publikacija putem web stranice izdavačke kuće Art Rabic. Korištenjem stranice i slanjem narudžbe, kupac prihvata navedene uslove u potpunosti.
          </p>
        </div>

        <div>
          <h2 className="font-serif text-2xl text-graphite mb-4">2. Narudžbe i potvrda</h2>
          <p className="text-muted leading-relaxed">
            Nakon slanja narudžbe kupac na e-mail dobija potvrdu s brojem narudžbe, pregledom naručenih knjiga i uputom za uplatu. Art Rabic zadržava pravo odbiti narudžbu u slučaju nedostupnosti naslova ili tehničke greške u prikazu cijena; u tom slučaju uplaćeni iznos vraćamo u cijelosti.
          </p>
        </div>

        <div>
          <h2 className="font-serif text-2xl text-graphite mb-4">3. Cijene</h2>
          <p className="text-muted leading-relaxed">
            Cijene su iskazane u konvertibilnim markama (KM) i u eurima i uključuju PDV gdje je primjenjivo. Kupci u Bosni i Hercegovini plaćaju u KM, a kupci iz inostranstva u eurima. Trošak dostave nije uključen u cijenu knjige; iznos se prikazuje u korpi prije potvrde narudžbe. Za narudžbu važe cijene u trenutku narudžbe; Art Rabic zadržava pravo izmjene cijena bez prethodne najave.
          </p>
        </div>

        <div>
          <h2 className="font-serif text-2xl text-graphite mb-4">4. Plaćanje i dostava</h2>
          <p className="text-muted leading-relaxed">
            Plaćanje se vrši uplatom na račun prema uputi iz e-maila s potvrdom narudžbe; iz inostranstva u eurima na devizni račun. Troškove banke snosi uplatilac, a kod uplate iz inostranstva i troškove posredničkih banaka. Knjige šaljemo BH Poštom nakon što uplata bude evidentirana. Rok dostave u Bosni i Hercegovini iznosi 2–4 radna dana od slanja pošiljke, a u inostranstvo zavisi od države.
          </p>
        </div>

        <div>
          <h2 className="font-serif text-2xl text-graphite mb-4">5. Povrat robe</h2>
          <p className="text-muted leading-relaxed">
            Kupac ima pravo na povrat knjige isključivo u slučaju fizičkog oštećenja ili pogrešne isporuke, i to u roku od 3 dana od prijema. Knjige koje su otvorene ili korištene ne mogu se vratiti. Troškove povrata snosi Art Rabic ukoliko je reklamacija osnovana.
          </p>
        </div>

        <div>
          <h2 className="font-serif text-2xl text-graphite mb-4">6. Zaštita podataka</h2>
          <p className="text-muted leading-relaxed">
            Lični podaci kupca prikupljaju se isključivo u svrhu realizacije narudžbe i neće se dijeliti s trećim stranama. Više informacija dostupno je u našim <Link href="/pravila-koristenja" className="text-brand-red hover:underline">Pravilima korištenja</Link>.
          </p>
        </div>

        <div>
          <h2 className="font-serif text-2xl text-graphite mb-4">7. Nadležnost</h2>
          <p className="text-muted leading-relaxed">
            Na sve sporove koji mogu nastati iz kupoprodajnog odnosa primjenjuju se propisi Bosne i Hercegovine. Nadležan je sud u Sarajevu.
          </p>
        </div>

        <div className="pt-4 border-t border-border-fine">
          <p className="text-sm text-muted">Datum posljednje izmjene: decembar 2026.</p>
        </div>

      </section>
    </div>
  );
}
