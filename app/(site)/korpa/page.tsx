import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { prodajaUkljucena } from '@/lib/postavke';
import KorpaContent from '@/components/korpa/KorpaContent';

// Korpa je transakcijski korak, ne sadržaj — ne ide u indeks.
export const metadata: Metadata = {
  title: 'Korpa',
  robots: { index: false, follow: true },
};

// Prekidač prodaje se mijenja iz admina; stranica ga mora čitati pri svakoj posjeti.
export const dynamic = 'force-dynamic';

export default async function KorpaPage() {
  if (!(await prodajaUkljucena())) redirect('/knjige');
  return <KorpaContent />;
}
