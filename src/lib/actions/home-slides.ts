'use server'

import { getSetting, updateSetting } from '@/lib/actions/site-settings'
import { verifyAdmin } from '@/lib/actions/auth'
import { revalidatePath, revalidateTag } from 'next/cache'

export interface HomeSlideConfig {
  id: string
  image: string
  mobileImage?: string
  badge?: string
  title?: string
  subtitle?: string
  ctaLabel?: string
  ctaHref?: string
  overlayOpacity?: number
  active: boolean
  order: number
}

const HOME_SLIDES_KEY = 'home_slides'

export async function getHomeSlides(): Promise<HomeSlideConfig[]> {
  try {
    const raw = await getSetting(HOME_SLIDES_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    return parsed
      .filter((s) => s && typeof s === 'object' && typeof s.image === 'string')
      .sort((a, b) => (Number(a.order) || 0) - (Number(b.order) || 0))
  } catch {
    return []
  }
}

export async function saveHomeSlidesAction(slides: HomeSlideConfig[]) {
  try {
    await verifyAdmin()
    const sanitized = slides
      .filter((s) => s && s.image && s.image.trim())
      .map((s, idx) => ({
        id: String(s.id || `slide-${idx + 1}`).slice(0, 60),
        image: s.image.trim().slice(0, 500),
        mobileImage: s.mobileImage?.trim().slice(0, 500) || '',
        badge: s.badge?.trim().slice(0, 80) || '',
        title: s.title?.trim().slice(0, 140) || '',
        subtitle: s.subtitle?.trim().slice(0, 260) || '',
        ctaLabel: s.ctaLabel?.trim().slice(0, 60) || '',
        ctaHref: s.ctaHref?.trim().slice(0, 250) || '/products',
        overlayOpacity: Math.min(80, Math.max(0, Number(s.overlayOpacity ?? 35))),
        active: Boolean(s.active),
        order: Number.isFinite(Number(s.order)) ? Number(s.order) : idx + 1,
      }))
      .sort((a, b) => a.order - b.order)

    const res = await updateSetting(
      HOME_SLIDES_KEY,
      JSON.stringify(sanitized),
      'homepage_content',
      'Slides plein écran de la page d’accueil'
    )

    if (!res.success) {
      return { success: false, error: res.error || 'Erreur lors de la sauvegarde.' }
    }

    revalidateTag('homepage', { expire: 0 })
    revalidatePath('/', 'layout')
    revalidatePath('/admin/sliders')
    return { success: true, slides: sanitized }
  } catch (err: any) {
    return { success: false, error: err?.message || 'Erreur serveur.' }
  }
}
