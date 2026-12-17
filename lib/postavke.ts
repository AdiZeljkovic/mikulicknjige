import { cache } from 'react'
import { prisma } from './prisma'
import type { PostavkeDostave } from './dostava'

export type Postavke = PostavkeDostave & { prodajaUkljucena: boolean }

/** Vrijednosti kad reda u bazi nema ili baza nije dostupna (npr. tokom Docker builda). */
export const ZADANE_POSTAVKE: Postavke = {
  prodajaUkljucena: false,
  dostavaBihKm: 7,
  zona1PrvaEur: 19,
  zona1SljedecaEur: 5,
  zona2PrvaEur: 22,
  zona2SljedecaEur: 8,
  zona3PrvaEur: 25,
  zona3SljedecaEur: 9,
}

const POLJA_IZNOSA = [
  'dostavaBihKm',
  'zona1PrvaEur', 'zona1SljedecaEur',
  'zona2PrvaEur', 'zona2SljedecaEur',
  'zona3PrvaEur', 'zona3SljedecaEur',
] as const

export type PoljeIznosa = (typeof POLJA_IZNOSA)[number]
export { POLJA_IZNOSA }

/**
 * Postavke prodaje. React cache spaja više poziva u istom renderu u jedan upit.
 * Kad baza ne odgovori, prodaja se tretira kao isključena — sigurnije je
 * privremeno sakriti korpu nego primati narudžbe po pogrešnim iznosima.
 */
export const getPostavke = cache(async (): Promise<Postavke> => {
  try {
    const red = await prisma.setting.findUnique({ where: { id: 1 } })
    if (!red) return ZADANE_POSTAVKE
    const out = { prodajaUkljucena: red.prodajaUkljucena } as Postavke
    for (const k of POLJA_IZNOSA) out[k] = Number(red[k])
    return out
  } catch (err) {
    console.error('[postavke] baza nedostupna, prodaja isključena', err)
    return ZADANE_POSTAVKE
  }
})

export async function prodajaUkljucena(): Promise<boolean> {
  return (await getPostavke()).prodajaUkljucena
}
