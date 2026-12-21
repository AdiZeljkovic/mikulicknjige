import type { Metadata } from 'next';
import ContactContent from '@/components/contact/ContactContent';
import JsonLd from '@/components/seo/JsonLd';
import { breadcrumbLd, absoluteUrl, buildMetadata, SITE } from '@/lib/seo';

const title = 'Kontakt';
const description =
  'Kontaktirajte izdavačku kuću Art Rabic — adresa u Sarajevu, kontakt forma i informacije o narudžbama i saradnji.';

export const metadata: Metadata = buildMetadata({
  title,
  description,
  path: '/kontakt',
});

export default function ContactPage() {
  return (
    <>
      <JsonLd
        data={breadcrumbLd([
          { name: 'Početna', path: '/' },
          { name: 'Kontakt', path: '/kontakt' },
        ])}
      />
      {/* Adresa i telefoni idu kroz Organization u korijenskom layoutu (lib/seo.ts). */}
      <JsonLd
        data={{
          '@context': 'https://schema.org',
          '@type': 'ContactPage',
          name: `${title} — ${SITE.name}`,
          url: absoluteUrl('/kontakt'),
          description,
          inLanguage: SITE.lang,
          about: { '@id': `${SITE.url}/#organization` },
        }}
      />
      <ContactContent />
    </>
  );
}
