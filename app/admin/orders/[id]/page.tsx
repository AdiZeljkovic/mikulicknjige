import { prisma } from '@/lib/prisma';
import { formatMoney, toId } from '@/lib/format';
import { notFound } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import OrderStatusForm from './OrderStatusForm';
import PaymentPaidForm from './PaymentPaidForm';
import { PAYMENT_LABELS, svrhaUplate } from '@/lib/placanje';

export default async function AdminOrderDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const orderId = toId(id);
  if (!orderId) notFound();

  const order = await prisma.order.findUnique({
    where: { id: orderId },
    include: { book: true, items: { orderBy: { id: 'asc' } } },
  });
  if (!order) notFound();

  const m = (n: unknown) => formatMoney(n, order.currency);
  // Stare narudžbe bez stavki (prije korpe) — prikaži jedinu knjigu.
  const stavke = order.items.length
    ? order.items
    : [{ title: order.book?.title ?? 'Obrisana knjiga', author: order.book?.author ?? '', quantity: 1, unitPrice: order.bookPrice }];

  const statusLabels: Record<string, string> = {
    PENDING: 'Na čekanju',
    CONFIRMED: 'Potvrđena',
    SHIPPED: 'Poslana',
    DELIVERED: 'Isporučena',
    CANCELLED: 'Otkazana',
  };

  return (
    <div className="p-8 max-w-4xl">
      <div className="mb-8">
        <Link href="/admin/orders" className="flex items-center gap-2 text-sm text-gray-500 hover:text-graphite mb-4">
          <ArrowLeft className="w-4 h-4" /> Nazad na narudžbe
        </Link>
        <div className="flex items-center gap-4">
          <h1 className="text-2xl font-semibold text-graphite">Narudžba #{order.id}</h1>
          <span className="text-sm text-gray-500">{order.createdAt.toLocaleDateString('bs')}</span>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Customer Info */}
        <div className="bg-white border border-gray-200 rounded-lg p-6">
          <h2 className="font-semibold text-graphite mb-4">Podaci kupca</h2>
          <dl className="space-y-2 text-sm">
            <div className="flex gap-2"><dt className="text-gray-500 w-24 flex-shrink-0">Ime:</dt><dd className="text-graphite font-medium">{order.firstName} {order.lastName}</dd></div>
            <div className="flex gap-2"><dt className="text-gray-500 w-24 flex-shrink-0">Email:</dt><dd className="text-graphite">{order.email}</dd></div>
            <div className="flex gap-2"><dt className="text-gray-500 w-24 flex-shrink-0">Telefon:</dt><dd className="text-graphite">{order.phone}</dd></div>
            <div className="flex gap-2"><dt className="text-gray-500 w-24 flex-shrink-0">Adresa:</dt><dd className="text-graphite">{order.address}</dd></div>
            <div className="flex gap-2"><dt className="text-gray-500 w-24 flex-shrink-0">Grad:</dt><dd className="text-graphite">{order.city}, {order.zip}</dd></div>
            <div className="flex gap-2"><dt className="text-gray-500 w-24 flex-shrink-0">Država:</dt><dd className="text-graphite">{order.country}</dd></div>
            {order.note && (
              <div className="flex gap-2"><dt className="text-gray-500 w-24 flex-shrink-0">Napomena:</dt><dd className="text-graphite whitespace-pre-wrap">{order.note}</dd></div>
            )}
          </dl>
        </div>

        {/* Stavke */}
        <div className="bg-white border border-gray-200 rounded-lg p-6">
          <h2 className="font-semibold text-graphite mb-4">Naručene knjige</h2>
          <ul className="divide-y divide-gray-100 mb-4">
            {stavke.map((s, i) => (
              <li key={i} className="py-2 flex justify-between gap-4 text-sm">
                <span>
                  <span className="block font-medium text-graphite">{s.title}</span>
                  <span className="block text-gray-500">{s.author} · {s.quantity} × {m(s.unitPrice)}</span>
                </span>
                <span className="text-graphite whitespace-nowrap">{m(Number(s.unitPrice) * s.quantity)}</span>
              </li>
            ))}
          </ul>
          <dl className="space-y-2 text-sm">
            <div className="flex justify-between"><dt className="text-gray-500">Knjige:</dt><dd className="text-graphite">{m(order.bookPrice)}</dd></div>
            <div className="flex justify-between"><dt className="text-gray-500">Dostava:</dt><dd className="text-graphite">{m(order.deliveryFee)}</dd></div>
            <div className="flex justify-between font-semibold text-base pt-2 border-t border-gray-100"><dt className="text-graphite">Ukupno:</dt><dd className="text-brand-red">{m(order.totalPrice)}</dd></div>
            <div className="flex justify-between pt-2"><dt className="text-gray-500">Plaćanje:</dt><dd className="text-graphite font-medium">{PAYMENT_LABELS[order.paymentMethod]}{order.currency === 'EUR' ? ' (devizni, EUR)' : ''}</dd></div>
          </dl>
        </div>

        {order.paymentMethod === 'UPLATA' && (
          <div className="bg-white border border-gray-200 rounded-lg p-6 md:col-span-2">
            <h2 className="font-semibold text-graphite mb-1">Uplata na račun</h2>
            <p className="text-sm text-gray-500 mb-4">Svrha uplate koju kupac navodi: &bdquo;{svrhaUplate(order.id)}&ldquo; · iznos {m(order.totalPrice)}</p>
            <PaymentPaidForm orderId={order.id} paidAt={order.paidAt ? order.paidAt.toISOString() : null} />
          </div>
        )}

        {/* Status Update */}
        <div className="bg-white border border-gray-200 rounded-lg p-6 md:col-span-2">
          <h2 className="font-semibold text-graphite mb-4">Status narudžbe</h2>
          <OrderStatusForm orderId={order.id} currentStatus={order.status} statusLabels={statusLabels} />
        </div>
      </div>
    </div>
  );
}
