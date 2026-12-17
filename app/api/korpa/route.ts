import { NextRequest, NextResponse } from 'next/server'
import { getClientIp } from '@/lib/ip'
import { rateLimit } from '@/lib/rate-limit'
import { getPostavke } from '@/lib/postavke'
import { obracunaj, ocistiDrzavu, ocistiStavke } from '@/lib/obracun'
import { BIH } from '@/lib/dostava'

/**
 * Obračun korpe za prikaz: trenutne cijene iz baze, dostava po državi i ukupno.
 * Korpa ga traži pri svakoj promjeni količine ili države.
 */
export async function POST(req: NextRequest) {
  const postavke = await getPostavke()
  if (!postavke.prodajaUkljucena) {
    return NextResponse.json({ error: 'Narudžbe putem stranice trenutno nisu moguće.' }, { status: 410 })
  }

  const limit = rateLimit(`korpa:${getClientIp(req)}`, 120, 60 * 1000)
  if (!limit.allowed) {
    return NextResponse.json(
      { error: 'Previše zahtjeva. Pokušajte ponovo za minutu.' },
      { status: 429, headers: { 'Retry-After': String(limit.retryAfter) } }
    )
  }

  try {
    const body = await req.json()
    const stavke = ocistiStavke(body?.items)
    // Dok kupac ne upiše naziv „druge države", računamo kao da je III zona.
    const drzava = ocistiDrzavu(body?.country, body?.countryOther) ?? (body?.country ? 'Druga država' : BIH)
    const obracun = await obracunaj(stavke, drzava, postavke)
    return NextResponse.json(obracun)
  } catch (err) {
    console.error('[korpa] obračun', err)
    return NextResponse.json({ error: 'Greška pri obračunu korpe' }, { status: 500 })
  }
}
