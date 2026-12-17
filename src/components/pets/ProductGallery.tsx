'use client'

import { useState, useRef, useEffect, useCallback } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import ImageWithFallback from '@/components/ImageWithFallback'

interface ProductGalleryProps {
    images: string[]
    title: string
    locale: string
}

export default function ProductGallery({ images, title, locale }: ProductGalleryProps) {
    const safeImages = images.length > 0 ? images : ['/logo.png']
    const [activeIndex, setActiveIndex] = useState(0)
    const [announcement, setAnnouncement] = useState('')
    const trackRef = useRef<HTMLDivElement>(null)
    const pendingTargetRef = useRef<number | null>(null)
    const rafRef = useRef<number | null>(null)

    const isRtl = locale === 'ar'

    const labels = {
        gallery: locale === 'ar' ? 'معرض صور المنتج' : locale === 'en' ? 'Product gallery' : 'Galerie du produit',
        prev: locale === 'ar' ? 'الصورة السابقة' : locale === 'en' ? 'Previous image' : 'Image précédente',
        next: locale === 'ar' ? 'الصورة التالية' : locale === 'en' ? 'Next image' : 'Image suivante',
        choose: locale === 'ar' ? 'اختر صورة' : locale === 'en' ? 'Choose an image' : 'Choisir une image',
        of: locale === 'ar' ? 'من' : locale === 'en' ? 'of' : 'sur',
        image: locale === 'ar' ? 'صورة' : locale === 'en' ? 'Image' : 'Image',
    }

    const scrollToSlide = useCallback((index: number) => {
        const track = trackRef.current
        if (!track) return
        const clamped = ((index % safeImages.length) + safeImages.length) % safeImages.length
        pendingTargetRef.current = clamped
        setActiveIndex(clamped)
        setAnnouncement(`${labels.image} ${clamped + 1} ${labels.of} ${safeImages.length}`)

        const slideEl = track.children[clamped] as HTMLElement | undefined
        if (!slideEl) return

        const reducedMotion = typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
        track.scrollTo({
            left: slideEl.offsetLeft,
            behavior: reducedMotion ? 'auto' : 'smooth',
        })
    }, [safeImages.length, labels.image, labels.of])

    useEffect(() => {
        const track = trackRef.current
        if (!track || safeImages.length <= 1) return

        const syncFromScroll = () => {
            if (pendingTargetRef.current !== null) return
            const trackRect = track.getBoundingClientRect()
            let closestIdx = 0
            let minDist = Infinity
            for (let i = 0; i < track.children.length; i++) {
                const child = track.children[i] as HTMLElement
                const dist = Math.abs(child.getBoundingClientRect().left - trackRect.left)
                if (dist < minDist) {
                    minDist = dist
                    closestIdx = i
                }
            }
            setActiveIndex((prev) => (prev === closestIdx ? prev : closestIdx))
        }

        const handleScroll = () => {
            if (rafRef.current) cancelAnimationFrame(rafRef.current)
            rafRef.current = requestAnimationFrame(syncFromScroll)
        }

        const handleScrollEnd = () => {
            pendingTargetRef.current = null
            syncFromScroll()
        }

        track.addEventListener('scroll', handleScroll, { passive: true })
        track.addEventListener('scrollend', handleScrollEnd)
        return () => {
            track.removeEventListener('scroll', handleScroll)
            track.removeEventListener('scrollend', handleScrollEnd)
            if (rafRef.current) cancelAnimationFrame(rafRef.current)
        }
    }, [safeImages.length])

    return (
        <section
            aria-roledescription="carousel"
            aria-label={labels.gallery}
            className="w-full"
        >
            <div className="relative overflow-hidden rounded-3xl border border-gray-200 bg-white">
                {/* Piste de défilement horizontal native avec snap */}
                <div
                    ref={trackRef}
                    tabIndex={safeImages.length > 1 ? 0 : undefined}
                    role="group"
                    aria-label={labels.gallery}
                    className={`flex snap-x snap-mandatory overscroll-x-contain no-scrollbar touch-auto ${
                        safeImages.length > 1 ? 'overflow-x-auto' : 'overflow-x-hidden'
                    }`}
                    style={{ scrollbarWidth: 'none' }}
                >
                    {safeImages.map((src, idx) => (
                        <div
                            key={`${src}-${idx}`}
                            role="group"
                            aria-roledescription="slide"
                            aria-label={`${idx + 1} ${labels.of} ${safeImages.length}`}
                            className="relative aspect-square w-full shrink-0 snap-center"
                        >
                            <ImageWithFallback
                                src={src}
                                alt={idx === 0 ? title : `${title} - ${labels.image} ${idx + 1}`}
                                fallback="/logo.png"
                                className="h-full w-full object-contain p-6 sm:p-8"
                                priority={idx === 0}
                                sizes="(max-width: 768px) 100vw, 50vw"
                            />
                        </div>
                    ))}
                </div>

                {/* Contrôles précédent / suivant + compteur */}
                {safeImages.length > 1 && (
                    <>
                        <button
                            type="button"
                            onClick={() => scrollToSlide(activeIndex - 1)}
                            aria-label={labels.prev}
                            className="absolute start-3 top-1/2 z-10 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-gray-200 bg-white/95 text-[#1A1C1F] shadow-sm hover:border-[#1976D2] hover:text-[#1976D2] focus-visible:outline-2 focus-visible:outline-[#1976D2] touch-manipulation transition-colors"
                        >
                            {isRtl ? <ChevronRight className="h-5 w-5" /> : <ChevronLeft className="h-5 w-5" />}
                        </button>
                        <button
                            type="button"
                            onClick={() => scrollToSlide(activeIndex + 1)}
                            aria-label={labels.next}
                            className="absolute end-3 top-1/2 z-10 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-gray-200 bg-white/95 text-[#1A1C1F] shadow-sm hover:border-[#1976D2] hover:text-[#1976D2] focus-visible:outline-2 focus-visible:outline-[#1976D2] touch-manipulation transition-colors"
                        >
                            {isRtl ? <ChevronLeft className="h-5 w-5" /> : <ChevronRight className="h-5 w-5" />}
                        </button>
                        <span className="pointer-events-none absolute bottom-3 end-3 rounded-full bg-[#1A1C1F]/80 px-2.5 py-1 text-[11px] font-bold text-white tabular-nums">
                            {activeIndex + 1} / {safeImages.length}
                        </span>
                    </>
                )}
            </div>

            <p className="sr-only" role="status" aria-live="polite">
                {announcement}
            </p>

            {/* Miniatures cliquables */}
            {safeImages.length > 1 && (
                <nav aria-label={labels.choose} className="mt-3 flex gap-2.5 overflow-x-auto pb-1">
                    {safeImages.map((src, idx) => {
                        const isActive = idx === activeIndex
                        return (
                            <button
                                key={`thumb-${src}-${idx}`}
                                type="button"
                                onClick={() => scrollToSlide(idx)}
                                aria-label={`${labels.image} ${idx + 1} ${labels.of} ${safeImages.length}`}
                                aria-current={isActive ? 'true' : undefined}
                                className={`relative h-16 w-16 sm:h-20 sm:w-20 shrink-0 overflow-hidden rounded-2xl bg-white transition-all touch-manipulation focus-visible:outline-2 focus-visible:outline-[#1976D2] ${
                                    isActive
                                        ? 'border-2 border-[#1976D2] ring-2 ring-[#1976D2]/25 opacity-100 scale-[1.03]'
                                        : 'border border-gray-200 opacity-70 hover:opacity-100 hover:border-gray-300'
                                }`}
                            >
                                <ImageWithFallback
                                    src={src}
                                    alt={`${title} - ${idx + 1}`}
                                    fallback="/logo.png"
                                    className="h-full w-full object-contain p-1.5"
                                    sizes="80px"
                                />
                            </button>
                        )
                    })}
                </nav>
            )}
        </section>
    )
}
