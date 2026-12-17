import { NextRequest, NextResponse } from 'next/server'
import { revalidatePath } from 'next/cache'
import { prisma } from '@/lib/prisma'
import { requireAdmin } from '@/lib/auth'
import { POLJA_IZNOSA } from '@/lib/postavke'

/**
 * Postavke prodaje iz admina: prekidač web prodaje i iznosi dostave.
 * Poslije izmjene se osvježavaju sve stranice sajta (dugmad, korpa, podnožje).
 */
export async function PUT(req: NextRequest) {
  const deny = await requireAdmin(req)
  if (deny) return deny

  try {
    const body = await req.json()
    const data: Record<string, number | boolean> = {}

    if (body?.prodajaUkljucena !== undefined) {
      if (typeof body.prodajaUkljucena !== 'boolean') {
        return NextResponse.json({ error: 'Nevažeća vrijednost prekidača' }, { status: 400 })
      }
      data.prodajaUkljucena = body.prodajaUkljucena
    }

    for (const k of POLJA_IZNOSA) {
      if (body?.[k] === undefined) continue
      const n = typeof body[k] === 'number' ? body[k] : parseFloat(String(body[k]).replace(',', '.'))
      if (!Number.isFinite(n) || n < 0 || n > 9999) {
        return NextResponse.json({ error: 'Iznosi dostave moraju biti brojevi od 0 do 9999' }, { status: 400 })
      }
      data[k] = Math.round(n * 100) / 100
    }

    if (Object.keys(data).length === 0) {
      return NextResponse.json({ error: 'Nema izmjena' }, { status: 400 })
    }

    const red = await prisma.setting.upsert({
      where: { id: 1 },
      update: data,
      create: { id: 1, ...data },
    })

    revalidatePath('/', 'layout')
    return NextResponse.json({ ok: true, prodajaUkljucena: red.prodajaUkljucena })
  } catch (err) {
    console.error('[postavke] PUT', err)
    return NextResponse.json({ error: 'Greška pri snimanju postavki' }, { status: 500 })
  }
}
