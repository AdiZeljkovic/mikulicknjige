import { prisma } from './prisma'
import { bookEurValue } from './format'
import { iznosDostave, zaokruzi, zonaDrzave, DRZAVE, DRUGA_DRZAVA } from './dostava'
import type { PostavkeDostave } from './dostava'

export const MAX_KOMADA = 20
export const MAX_STAVKI = 30

export type StavkaZahtjeva = { id: number; qty: number }

export type StavkaObracuna = {
  bookId: number
  title: string
  author: string
  image: string
  quantity: number
  unitPrice: number
  lineTotal: number
}

export type Obracun = {
  currency: 'BAM' | 'EUR'
  country: string
  items: StavkaObracuna[]
  /** ID-jevi iz korpe kojih više nema ili nisu na stanju. */
  unavailable: number[]
  brojKnjiga: number
  subtotal: number
  deliveryFee: number
  total: number
}

/** Očisti stavke iz korpe: cijeli brojevi, količina 1–20, bez duplikata. */
export function ocistiStavke(raw: unknown): StavkaZahtjeva[] {
  if (!Array.isArray(raw)) return []
  const zbir = new Map<number, number>()
  for (const s of raw.slice(0, MAX_STAVKI)) {
    const id = Number((s as { id?: unknown })?.id)
    const qty = Number((s as { qty?: unknown })?.qty)
    if (!Number.isInteger(id) || id <= 0 || !Number.isInteger(qty) || qty <= 0) continue
    zbir.set(id, Math.min(MAX_KOMADA, (zbir.get(id) ?? 0) + qty))
  }
  return [...zbir].map(([id, qty]) => ({ id, qty }))
}

/**
 * Država sa forme. Ponuđene države se prihvataju kako jesu; za „Druga država"
 * kupac upisuje naziv sam (računa se III zona).
 */
export function ocistiDrzavu(izbor: unknown, upisana: unknown): string | null {
  const d = typeof izbor === 'string' ? izbor.trim() : ''
  if (d === DRUGA_DRZAVA) {
    const u = typeof upisana === 'string' ? upisana.trim().slice(0, 80) : ''
    return u.length >= 2 ? u : null
  }
  return DRZAVE.includes(d) ? d : null
}

/**
 * Cijene i dostava se UVIJEK računaju ovdje, iz baze i postavki — korpa u
 * pregledniku šalje samo ID-jeve i količine, nikad iznose.
 */
export async function obracunaj(
  stavke: StavkaZahtjeva[],
  country: string,
  postavke: PostavkeDostave,
): Promise<Obracun> {
  const currency = zonaDrzave(country) === null ? 'BAM' : 'EUR'
  const knjige = stavke.length
    ? await prisma.book.findMany({
        where: { id: { in: stavke.map(s => s.id) } },
        select: { id: true, title: true, author: true, price: true, priceEur: true, imageUrl: true, inStock: true, hidden: true },
      })
    : []
  const poId = new Map(knjige.map(k => [k.id, k]))

  const items: StavkaObracuna[] = []
  const unavailable: number[] = []
  for (const s of stavke) {
    const k = poId.get(s.id)
    if (!k || !k.inStock || k.hidden) {
      unavailable.push(s.id)
      continue
    }
    const unitPrice = currency === 'EUR' ? bookEurValue(k) : Number(k.price)
    items.push({
      bookId: k.id,
      title: k.title,
      author: k.author,
      image: k.imageUrl || '/book-placeholder.svg',
      quantity: s.qty,
      unitPrice,
      lineTotal: zaokruzi(unitPrice * s.qty),
    })
  }

  const brojKnjiga = items.reduce((n, i) => n + i.quantity, 0)
  const subtotal = zaokruzi(items.reduce((n, i) => n + i.lineTotal, 0))
  const deliveryFee = brojKnjiga > 0 ? iznosDostave(country, brojKnjiga, postavke) : 0

  return {
    currency,
    country,
    items,
    unavailable,
    brojKnjiga,
    subtotal,
    deliveryFee,
    total: zaokruzi(subtotal + deliveryFee),
  }
}
