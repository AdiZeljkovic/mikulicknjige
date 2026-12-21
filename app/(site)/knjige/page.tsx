import type { Metadata } from 'next';
import BooksListContent from '@/components/books/BooksListContent';
import JsonLd from '@/components/seo/JsonLd';
import { prisma } from '@/lib/prisma';
import { bookToUI } from '@/lib/format';
import { prodajaUkljucena } from '@/lib/postavke';
import { bookListLd, breadcrumbLd, buildMetadata } from '@/lib/seo';

export const metadata: Metadata = buildMetadata({
  title: 'Naše knjige',
  description:
    'Kompletan katalog izdavačke kuće Art Rabic — preko 160 naslova: monografije, knjige o Sarajevu i historiji BiH, eseji i umjetnost.',
  path: '/knjige',
});

// Render na zahtjev umjesto pri buildu: u kontejnerskom deployu baza ne
// postoji dok se image gradi, a prazan katalog keširan sat vremena bio bi
// gori od jednog upita po posjeti. Katalog se ionako mijenja iz admina.
export const dynamic = 'force-dynamic';

export default async function BooksPage() {
  const [dbBooks, prodaja] = await Promise.all([
    prisma.book.findMany({
      where: { hidden: false },
      select: {
        id: true, title: true, author: true, price: true, priceEur: true, imageUrl: true, inStock: true,
        category: { select: { title: true } },
      },
      orderBy: { createdAt: 'desc' },
    }),
    prodajaUkljucena(),
  ]);

  const books = dbBooks.map(bookToUI);

  return (
    <>
      <JsonLd
        data={breadcrumbLd([
          { name: 'Početna', path: '/' },
          { name: 'Naše knjige', path: '/knjige' },
        ])}
      />
      <JsonLd data={bookListLd(dbBooks)} />
      <BooksListContent books={books} prodaja={prodaja} />
    </>
  );
}
