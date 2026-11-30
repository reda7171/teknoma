'use server'

import { prisma } from '@/lib/prisma'
import { verifyAdmin } from '@/lib/actions/auth'
import { revalidatePath } from 'next/cache'

function slugify(str: string): string {
  return (
    str
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 100) || 'brand'
  )
}

export async function getAdminBrands() {
  await verifyAdmin()
  const [brands, counts] = await Promise.all([
    prisma.brand.findMany({
      orderBy: [{ displayOrder: 'asc' }, { name: 'asc' }],
    }),
    prisma.book.groupBy({
      by: ['author'],
      _count: { id: true },
    }),
  ])

  const countMap = new Map<string, number>()
  for (const row of counts) {
    if (row.author) countMap.set(row.author.trim().toLowerCase(), row._count.id)
  }

  return brands.map((b) => ({
    ...b,
    productCount: countMap.get(b.name.trim().toLowerCase()) || 0,
  }))
}

export async function upsertBrandAction(data: {
  id?: string
  name: string
  logo?: string | null
  description?: string | null
  displayOrder?: number
  active?: boolean
}) {
  try {
    await verifyAdmin()
    const cleanName = data.name.trim().slice(0, 100)
    if (!cleanName) return { success: false, error: 'Le nom de la marque est requis.' }

    const slug = slugify(cleanName)
    const payload = {
      name: cleanName,
      slug,
      logo: data.logo?.trim() || null,
      description: data.description?.trim() || null,
      displayOrder: Number.isFinite(Number(data.displayOrder)) ? Number(data.displayOrder) : 0,
      active: data.active ?? true,
    }

    const brand = data.id
      ? await prisma.brand.update({ where: { id: data.id }, data: payload })
      : await prisma.brand.upsert({
          where: { name: cleanName },
          update: payload,
          create: payload,
        })

    revalidatePath('/admin/brands')
    revalidatePath('/', 'layout')
    return { success: true, brand }
  } catch (err: any) {
    return { success: false, error: err?.message || 'Erreur lors de la sauvegarde.' }
  }
}

export async function deleteBrandAction(id: string) {
  try {
    await verifyAdmin()
    await prisma.brand.delete({ where: { id } })
    revalidatePath('/admin/brands')
    revalidatePath('/', 'layout')
    return { success: true }
  } catch (err: any) {
    return { success: false, error: err?.message || 'Erreur lors de la suppression.' }
  }
}

export async function syncBrandsFromCatalogAction() {
  try {
    await verifyAdmin()
    const rows = await prisma.book.findMany({
      where: { active: true },
      select: { author: true },
      distinct: ['author'],
    })

    let added = 0
    for (const r of rows) {
      const name = r.author?.trim()
      if (!name) continue
      const existing = await prisma.brand.findUnique({ where: { name } })
      if (!existing) {
        await prisma.brand.create({
          data: {
            name: name.slice(0, 100),
            slug: slugify(name),
            active: true,
            displayOrder: 50,
          },
        })
        added++
      }
    }

    revalidatePath('/admin/brands')
    revalidatePath('/', 'layout')
    return { success: true, added }
  } catch (err: any) {
    return { success: false, error: err?.message || 'Erreur lors de la synchronisation.' }
  }
}
