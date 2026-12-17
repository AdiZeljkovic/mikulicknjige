import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { getPostavke } from '@/lib/postavke';
import { formatPrice } from '@/lib/format';
import JsonLd from '@/components/seo/JsonLd';
import { breadcrumbLd, absoluteUrl, buildMetadata, SITE } from '@/lib/seo';

export const metadata: Metadata = buildMetadata({
  title: 'O kupovini',
  description:
    'Kako naručiti knjige Art Rabica: korpa za više naslova, plaćanje uplatom na račun, dostava BH Poštom u BiH i inostranstvo, lično preuzimanje u Sarajevu i reklamacije.',
  path: '/o-kupovini',
});

// Prekidač prodaje i iznos dostave dolaze iz admina.
export const dynamic = 'force-dynamic';

// Odgovori moraju doslovno odgovarati tekstu na stranici — Google odbacuje
// FAQ markup koji se ne poklapa sa vidljivim sadržajem.
function faq(dostavaBih: string) {
  return [
    {
      q: 'Kako naručiti?',
      a: 'Knjige dodajte u korpu — možete naručiti više različitih naslova i više primjeraka istog naslova. U korpi odaberite državu dostave i upišite svoje podatke. Odmah nakon narudžbe na e-mail dobijate potvrdu s uputom za uplatu i tačnim iznosom.',
    },
    {
      q: 'Načini plaćanja',
      a: 'Plaćanje se vrši uplatom na račun. Uputu za uplatu (račun, svrhu uplate i iznos) dobijate e-mailom odmah nakon narudžbe. Iz inostranstva se plaća u eurima na devizni račun; IBAN i SWIFT su u e-mailu. Troškove banke snosi uplatilac (kod uplate iz inostranstva i troškove posredničkih banaka). Za institucije i pravna lica moguće je virmansko plaćanje uz prethodni dogovor.',
    },
    {
      q: 'Cijene',
      a: 'Cijene su iskazane u konvertibilnim markama (KM) i u eurima. Kupci u Bosni i Hercegovini plaćaju u KM, a kupci iz inostranstva u eurima.',
    },
    {
      q: 'Dostava',
      a: `Knjige šaljemo BH Poštom čim uplata bude evidentirana. Dostava u Bosni i Hercegovini iznosi ${dostavaBih} po narudžbi, bez obzira na broj knjiga, i traje 2–4 radna dana. Za inostranstvo se poštarina računa prema zoni BH Pošte i broju knjiga; tačan iznos vidite u korpi prije potvrde narudžbe. Rok dostave u inostranstvo zavisi od države.`,
    },
    {
      q: 'Preuzimanje lično',
      a: 'Knjige je moguće preuzeti lično u prostorijama izdavačke kuće Art Rabic u Sarajevu. Molimo da se prethodno najavite putem telefona ili emaila kako bismo osigurali dostupnost željenih naslova.',
    },
    {
      q: 'Povrat i reklamacije',
      a: 'U slučaju da ste primili oštećenu ili pogrešnu knjigu, molimo da nas kontaktirate u roku od 3 dana od prijema pošiljke. Zamjenu ili povrat novca rješavamo u najkraćem mogućem roku.',
    },
  ];
}

export default async function OKupoviniPage() {
  const postavke = await getPostavke();
  if (!postavke.prodajaUkljucena) redirect('/kontakt');
  const pitanja = faq(formatPrice(postavke.dostavaBihKm));

  return (
    <div className="bg-white min-h-screen pt-24">
      <JsonLd
        data={breadcrumbLd([
          { name: 'Početna', path: '/' },
          { name: 'O kupovini', path: '/o-kupovini' },
        ])}
      />
      <JsonLd
        data={{
          '@context': 'https://schema.org',
          '@type': 'FAQPage',
          url: absoluteUrl('/o-kupovini'),
          inLanguage: SITE.lang,
          mainEntity: pitanja.map(item => ({
            '@type': 'Question',
            name: item.q,
            acceptedAnswer: { '@type': 'Answer', text: item.a },
          })),
        }}
      />
      <section className="bg-[url('/hero-kontakt.webp')] bg-cover bg-center py-14 sm:py-20 md:py-28 text-center px-4 sm:px-6 relative overflow-hidden">
        <div className="max-w-3xl mx-auto relative z-10">
          <div className="w-16 h-1 bg-brand-red mx-auto mb-8"></div>
          <h1 className="text-3xl sm:text-4xl md:text-5xl font-serif text-graphite mb-6">O kupovini</h1>
          <p className="text-lg text-graphite/70 font-light">Sve što trebate znati o naručivanju, plaćanju i dostavi.</p>
        </div>
      </section>

      <section className="max-w-3xl mx-auto px-6 py-16 md:py-24 space-y-12">
        {pitanja.map(item => (
          <div key={item.q}>
            <h2 className="font-serif text-2xl text-graphite mb-4">{item.q}</h2>
            <p className="text-muted leading-relaxed">{item.a}</p>
          </div>
        ))}

        <div className="pt-4 border-t border-border-fine">
          <p className="text-sm text-muted">
            Za dodatna pitanja možete nas kontaktirati na <Link href="/kontakt" className="text-brand-red hover:underline">stranici za kontakt</Link> ili direktno na email ili telefon.
          </p>
        </div>
      </section>
    </div>
  );
}
