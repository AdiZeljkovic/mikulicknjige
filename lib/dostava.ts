/**
 * Države, zone BH Pošte i obračun dostave.
 *
 * Zone su iz Cjenovnika poštanskih usluga JP BH Pošta (važi od 01.05.2025.,
 * „Zone udaljenosti za pošiljke u međunarodnom poštanskom prometu"):
 * I = Evropa (sa Turskom, Izraelom i Rusijom), II = SAD i Kanada,
 * III = ostatak svijeta. Iznosi su u postavkama (admin), ne ovdje.
 */

export const BIH = 'Bosna i Hercegovina'

/** Fiksni kurs konvertibilne marke: 1 € = 1,95583 KM. */
export const KURS_EUR = 1.95583

export type Zona = 1 | 2 | 3

const ZONA_1 = [
  'Albanija', 'Andora', 'Armenija', 'Austrija', 'Belgija', 'Bjelorusija', 'Bugarska',
  'Crna Gora', 'Češka', 'Cipar', 'Danska', 'Estonija', 'Finska', 'Francuska', 'Grčka',
  'Hrvatska', 'Irska', 'Island', 'Italija', 'Izrael', 'Kosovo', 'Latvija', 'Lihtenštajn',
  'Litvanija', 'Luksemburg', 'Mađarska', 'Malta', 'Moldavija', 'Monako', 'Nizozemska',
  'Njemačka', 'Norveška', 'Poljska', 'Portugal', 'Rumunija', 'Rusija', 'San Marino',
  'Sjeverna Makedonija', 'Slovačka', 'Slovenija', 'Srbija', 'Španija', 'Švedska',
  'Švicarska', 'Turska', 'Ukrajina', 'Vatikan', 'Velika Britanija',
]

const ZONA_2 = ['Kanada', 'SAD']

const ZONA_3 = [
  'Argentina', 'Australija', 'Brazil', 'Čile', 'Japan', 'Južnoafrička Republika',
  'Katar', 'Kina', 'Novi Zeland', 'Saudijska Arabija', 'Ujedinjeni Arapski Emirati',
]

/** Kupac upisuje naziv države sam; dostava se računa po III zoni. */
export const DRUGA_DRZAVA = 'Druga država'

const ZONE = new Map<string, Zona>([
  ...ZONA_1.map(d => [d, 1] as const),
  ...ZONA_2.map(d => [d, 2] as const),
  ...ZONA_3.map(d => [d, 3] as const),
])

/** Izbor države na formi: BiH prva, ostale abecedno, „Druga država" na kraju. */
export const DRZAVE: string[] = [
  BIH,
  ...[...ZONE.keys()].sort((a, b) => a.localeCompare(b, 'bs')),
  DRUGA_DRZAVA,
]

/** null = BiH (dostava u KM), inače zona BH Pošte. Nepoznata država = III zona. */
export function zonaDrzave(drzava: string): Zona | null {
  if (drzava === BIH) return null
  return ZONE.get(drzava) ?? 3
}

export function zaokruzi(n: number): number {
  return Math.round(n * 100) / 100
}

/** Cijena u eurima: ručna cijena izdavača ako postoji, inače preračun iz KM. */
export function cijenaEur(km: number, rucnaEur: number | null | undefined): number {
  if (rucnaEur !== null && rucnaEur !== undefined && !isNaN(rucnaEur) && rucnaEur > 0) return rucnaEur
  return zaokruzi(km / KURS_EUR)
}

export type PostavkeDostave = {
  dostavaBihKm: number
  zona1PrvaEur: number
  zona1SljedecaEur: number
  zona2PrvaEur: number
  zona2SljedecaEur: number
  zona3PrvaEur: number
  zona3SljedecaEur: number
}

/** Dostava za narudžbu: BiH fiksno u KM, inostranstvo prva knjiga + svaka sljedeća u €. */
export function iznosDostave(drzava: string, brojKnjiga: number, p: PostavkeDostave): number {
  const zona = zonaDrzave(drzava)
  if (zona === null) return p.dostavaBihKm
  const [prva, sljedeca] =
    zona === 1 ? [p.zona1PrvaEur, p.zona1SljedecaEur]
    : zona === 2 ? [p.zona2PrvaEur, p.zona2SljedecaEur]
    : [p.zona3PrvaEur, p.zona3SljedecaEur]
  return zaokruzi(prva + sljedeca * Math.max(0, brojKnjiga - 1))
}
