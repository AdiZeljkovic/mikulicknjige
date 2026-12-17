import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireAdmin } from '@/lib/auth'
import { getClientIp } from '@/lib/ip'
import { rateLimit } from '@/lib/rate-limit'
import { sendOrderConfirmation, sendOrderNotification, type OrderMail } from '@/lib/email'
import { getPostavke } from '@/lib/postavke'
import { obracunaj, ocistiDrzavu, ocistiStavke } from '@/lib/obracun'

const VALID_STATUSES = ['PENDING', 'CONFIRMED', 'SHIPPED', 'DELIVERED', 'CANCELLED']
const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const phoneRegex = /^[+\d][\d\s\-/()]{7,19}$/

/** Očisti i skrati string na maksimalnu dužinu kolone u bazi. */
function str(value: unknown, max: number): string {
  return typeof value === 'string' ? value.trim().slice(0, max) : ''
}

export async function GET(req: NextRequest) {
  const deny = await requireAdmin(req)
  if (deny) return deny

  try {
    const { searchParams } = new URL(req.url)
    const status = searchParams.get('status')

    const orders = await prisma.order.findMany({
      where: status && VALID_STATUSES.includes(status)
        ? { status: status as 'PENDING' | 'CONFIRMED' | 'SHIPPED' | 'DELIVERED' | 'CANCELLED' }
        : undefined,
      include: { items: true, book: { include: { category: true } } },
      orderBy: { createdAt: 'desc' },
    })
    return NextResponse.json(orders)
  } catch {
    return NextResponse.json({ error: 'Greška pri dohvatu narudžbi' }, { status: 500 })
  }
}

export async function POST(req: NextRequest) {
  const postavke = await getPostavke()
  if (!postavke.prodajaUkljucena) {
    return NextResponse.json(
      { error: 'Narudžbe putem stranice trenutno nisu moguće.' },
      { status: 410 }
    )
  }

  const limit = rateLimit(`order:${getClientIp(req)}`, 5, 60 * 60 * 1000)
  if (!limit.allowed) {
    return NextResponse.json(
      { error: 'Previše narudžbi u kratkom roku. Pokušajte ponovo kasnije.' },
      { status: 429, headers: { 'Retry-After': String(limit.retryAfter) } }
    )
  }

  try {
    const body = await req.json()

    const stavke = ocistiStavke(body?.items)
    const country = ocistiDrzavu(body?.country, body?.countryOther)
    const firstName = str(body?.firstName, 60)
    const lastName = str(body?.lastName, 60)
    const email = str(body?.email, 180)
    const phone = str(body?.phone, 30)
    const address = str(body?.address, 180)
    const city = str(body?.city, 80)
    const zip = str(body?.zip, 20)
    const note = str(body?.note, 1000)

    if (stavke.length === 0) {
      return NextResponse.json({ error: 'Korpa je prazna' }, { status: 400 })
    }
    if (!firstName || !lastName || !email || !phone || !address || !city || !zip) {
      return NextResponse.json({ error: 'Sva obavezna polja moraju biti popunjena' }, { status: 400 })
    }
    if (!country) {
      return NextResponse.json({ error: 'Odaberite državu (ili upišite naziv države)' }, { status: 400 })
    }
    if (!emailRegex.test(email)) {
      return NextResponse.json({ error: 'Unesite ispravnu email adresu' }, { status: 400 })
    }
    if (!phoneRegex.test(phone)) {
      return NextResponse.json({ error: 'Unesite ispravan broj telefona' }, { status: 400 })
    }

    const obracun = await obracunaj(stavke, country, postavke)
    if (obracun.unavailable.length > 0) {
      return NextResponse.json(
        { error: 'Neke knjige iz korpe više nisu dostupne. Osvježite korpu i pokušajte ponovo.', unavailable: obracun.unavailable },
        { status: 409 }
      )
    }

    // Isti email unutar minute = dupli klik na „Potvrdi", vrati postojeću narudžbu
    const recent = await prisma.order.findFirst({
      where: { email, createdAt: { gt: new Date(Date.now() - 60_000) } },
      orderBy: { createdAt: 'desc' },
    })
    if (recent) {
      return NextResponse.json(
        { id: recent.id, email: recent.email, currency: recent.currency, total: Number(recent.totalPrice) },
        { status: 200 }
      )
    }

    const order = await prisma.order.create({
      data: {
        firstName,
        lastName,
        email,
        phone,
        address,
        city,
        zip,
        country,
        currency: obracun.currency,
        bookPrice: obracun.subtotal,
        deliveryFee: obracun.deliveryFee,
        totalPrice: obracun.total,
        paymentMethod: 'UPLATA',
        note: note || null,
        items: {
          create: obracun.items.map(i => ({
            bookId: i.bookId,
            title: i.title,
            author: i.author,
            quantity: i.quantity,
            unitPrice: i.unitPrice,
          })),
        },
      },
    })

    // Email je best-effort — narudžba je već spremljena, ne blokiraj odgovor kupcu
    const mail: OrderMail = {
      id: order.id,
      firstName, lastName, email, phone, address, city, zip, country,
      note: order.note,
      currency: obracun.currency,
      items: obracun.items.map(i => ({ title: i.title, author: i.author, quantity: i.quantity, unitPrice: i.unitPrice })),
      subtotal: obracun.subtotal,
      deliveryFee: obracun.deliveryFee,
      total: obracun.total,
    }
    void Promise.allSettled([
      sendOrderConfirmation(mail),
      sendOrderNotification(mail),
    ]).then(results => {
      for (const r of results) {
        if (r.status === 'rejected') console.error('[email] narudžba', order.id, r.reason)
      }
    })

    return NextResponse.json(
      { id: order.id, email: order.email, currency: obracun.currency, total: obracun.total },
      { status: 201 }
    )
  } catch (err) {
    console.error('[orders] POST', err)
    return NextResponse.json({ error: 'Greška pri kreiranju narudžbe' }, { status: 500 })
  }
}
