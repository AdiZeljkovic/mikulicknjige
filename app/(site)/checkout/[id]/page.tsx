import { notFound, redirect } from 'next/navigation';
import { toId } from '@/lib/format';

/**
 * Stari checkout za jednu knjigu (do 12/2026). Kupovina sada ide kroz korpu,
 * pa stari linkovi vode na stranicu knjige gdje je „Dodaj u korpu".
 */
export default async function CheckoutPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const bookId = toId(id);
  if (!bookId) notFound();
  redirect(`/knjige/${bookId}`);
}
