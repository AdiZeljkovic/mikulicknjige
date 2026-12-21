import { NextRequest, NextResponse } from 'next/server'
import { revalidatePath } from 'next/cache'
import { prisma } from '@/lib/prisma'
import { requireAdmin } from '@/lib/auth'

export async function GET() {
  try {
    const books = await prisma.book.findMany({
      where: { hidden: false },
      include: { category: true },
      orderBy: { createdAt: 'desc' },
    })
    return NextResponse.json(books)
  } catch {
    return NextResponse.json({ error: 'Greška pri dohvatu knjiga' }, { status: 500 })
  }
}

export async function POST(req: NextRequest) {
  const deny = await requireAdmin(req)
  if (deny) return deny

  try {
    const body = await req.json()
    const { title, author, price, priceEur, categoryId, imageUrl, description, isbn, pages, format, year, inStock, hidden, featured } = body

    if (!String(title ?? '').trim() || !String(author ?? '').trim()) {
      return NextResponse.json({ error: 'Naslov i autor su obavezni' }, { status: 400 })
    }

    // `!price` bi odbacilo i cijenu 0, pa provjeravamo eksplicitno
    const parsedPrice = parseFloat(price)
    if (price === undefined || price === null || price === '' || isNaN(parsedPrice) || parsedPrice < 0) {
      return NextResponse.json({ error: 'Nevažeća cijena' }, { status: 400 })
    }

    // Cijena u eurima je neobavezna: prazno = nema je.
    const noEur = priceEur === undefined || priceEur === null || priceEur === ''
    const parsedEur = noEur ? null : parseFloat(priceEur)
    if (parsedEur !== null && (isNaN(parsedEur) || parsedEur < 0)) {
      return NextResponse.json({ error: 'Nevažeća cijena u eurima' }, { status: 400 })
    }

    const cleanImageUrl = imageUrl ? String(imageUrl).trim() : ''
    if (cleanImageUrl && !cleanImageUrl.startsWith('/')) {
      return NextResponse.json(
        { error: 'URL slike mora biti lokalna putanja (npr. /images/knjige/1.jpg)' },
        { status: 400 }
      )
    }

    const book = await prisma.book.create({
      data: {
        title: String(title).trim().slice(0, 190),
        author: String(author).trim().slice(0, 190),
        price: parsedPrice,
        priceEur: parsedEur,
        categoryId: categoryId ? parseInt(categoryId) : null,
        imageUrl: cleanImageUrl || null,
        description: description || null,
        isbn: isbn || null,
        pages: pages ? parseInt(pages) : null,
        format: format || null,
        year: year ? parseInt(year) : null,
        inStock: inStock ?? true,
        hidden: hidden ?? false,
        featured: featured ?? false,
      },
      include: { category: true },
    })

    revalidatePath('/')
    revalidatePath('/knjige')

    return NextResponse.json(book, { status: 201 })
  } catch (err) {
    console.error('[books] POST', err)
    return NextResponse.json({ error: 'Greška pri kreiranju knjige' }, { status: 500 })
  }
}
