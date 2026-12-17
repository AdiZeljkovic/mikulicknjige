import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';
import { KorpaProvider } from '@/components/korpa/KorpaProvider';
import { prodajaUkljucena } from '@/lib/postavke';

// Prekidač prodaje (admin → Postavke) utiče na zaglavlje i podnožje svih
// stranica. Admin pri promjeni osvježava sve stranice odmah; ovo je rezerva
// za stranice napravljene u Docker buildu, gdje baze nema.
export const revalidate = 300;

export default async function SiteLayout({children}: {children: React.ReactNode}) {
  const prodaja = await prodajaUkljucena();
  return (
    <KorpaProvider>
      <Header prodaja={prodaja} />
      <main className="flex-1">{children}</main>
      <Footer prodaja={prodaja} />
    </KorpaProvider>
  );
}
