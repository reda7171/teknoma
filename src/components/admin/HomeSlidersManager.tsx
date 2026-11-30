'use client'

import { useState } from 'react'
import {
  Plus,
  Upload,
  Trash2,
  Save,
  CheckCircle2,
  AlertCircle,
  ImageIcon,
  Ruler,
  ArrowUp,
  ArrowDown,
} from 'lucide-react'
import { saveHomeSlidesAction, type HomeSlideConfig } from '@/lib/actions/home-slides'

const RECOMMENDED_DESKTOP = { width: 1400, height: 460, ratio: '3:1', maxMb: 2 }
const RECOMMENDED_MOBILE = { width: 800, height: 450, ratio: '16:9', maxMb: 1 }

function createEmptySlide(order: number): HomeSlideConfig {
  return {
    id: `slide-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    image: '',
    mobileImage: '',
    badge: '',
    title: '',
    subtitle: '',
    ctaLabel: '',
    ctaHref: '/products',
    overlayOpacity: 25,
    active: true,
    order,
  }
}

export default function HomeSlidersManager({
  initialSlides,
}: {
  initialSlides: HomeSlideConfig[]
}) {
  const [slides, setSlides] = useState<HomeSlideConfig[]>(
    initialSlides.length > 0 ? initialSlides : []
  )
  const [saving, setSaving] = useState(false)
  const [uploadingKey, setUploadingKey] = useState<string | null>(null)
  const [dimensions, setDimensions] = useState<Record<string, { w: number; h: number }>>({})
  const [toast, setToast] = useState<{ type: 'success' | 'error'; text: string } | null>(null)

  const notify = (type: 'success' | 'error', text: string) => {
    setToast({ type, text })
    setTimeout(() => setToast(null), 4000)
  }

  const updateSlide = (id: string, patch: Partial<HomeSlideConfig>) => {
    setSlides((prev) => prev.map((s) => (s.id === id ? { ...s, ...patch } : s)))
  }

  const handleUpload = async (
    slideId: string,
    field: 'image' | 'mobileImage',
    file: File
  ) => {
    const key = `${slideId}:${field}`
    setUploadingKey(key)
    try {
      const fd = new FormData()
      fd.append('file', file)
      const res = await fetch('/api/upload', { method: 'POST', body: fd })
      const data = await res.json()
      if (!res.ok || !data.url) {
        notify('error', data.error || 'Échec du téléversement.')
        return
      }
      updateSlide(slideId, { [field]: data.url })
      notify('success', 'Image téléversée. Cliquez sur « Enregistrer tout » pour publier.')
    } catch {
      notify('error', 'Erreur réseau lors du téléversement.')
    } finally {
      setUploadingKey(null)
    }
  }

  const moveSlide = (idx: number, dir: -1 | 1) => {
    const target = idx + dir
    if (target < 0 || target >= slides.length) return
    const next = [...slides]
    const [item] = next.splice(idx, 1)
    next.splice(target, 0, item)
    setSlides(next.map((s, i) => ({ ...s, order: i + 1 })))
  }

  const handleSaveAll = async () => {
    const valid = slides.filter((s) => s.image.trim() !== '')
    if (slides.length > 0 && valid.length === 0) {
      notify('error', 'Ajoutez au moins une image de slide avant d’enregistrer.')
      return
    }
    setSaving(true)
    const res = await saveHomeSlidesAction(valid)
    setSaving(false)
    if (res.success) {
      if (res.slides) setSlides(res.slides)
      notify('success', `${valid.length} slide(s) enregistrée(s) et publiée(s) !`)
    } else {
      notify('error', res.error || 'Erreur lors de la sauvegarde.')
    }
  }

  return (
    <div className="space-y-6">
      {toast && (
        <div
          role="alert"
          className={`fixed bottom-5 end-5 z-50 flex items-center gap-2.5 rounded-2xl px-4 py-3 text-xs font-bold shadow-xl ${
            toast.type === 'success'
              ? 'bg-[#1A1C1F] text-[#75C300]'
              : 'bg-red-600 text-white'
          }`}
        >
          {toast.type === 'success' ? (
            <CheckCircle2 className="h-4 w-4" />
          ) : (
            <AlertCircle className="h-4 w-4" />
          )}
          <span>{toast.text}</span>
        </div>
      )}

      {/* Bandeau d'information des mesures recommandées */}
      <div className="flex flex-col gap-4 rounded-3xl border border-blue-100 bg-blue-50/70 p-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[#1976D2] text-white">
            <Ruler className="h-5 w-5" />
          </div>
          <div>
            <p className="text-xs font-black uppercase tracking-wider text-[#1A1C1F]">
              Mesures recommandées pour les bannières plein slide
            </p>
            <p className="mt-1 text-xs text-gray-600">
              <strong>Desktop :</strong> {RECOMMENDED_DESKTOP.width} × {RECOMMENDED_DESKTOP.height} px (ratio {RECOMMENDED_DESKTOP.ratio}, max {RECOMMENDED_DESKTOP.maxMb} Mo, WebP/JPG/PNG) ·{' '}
              <strong>Mobile (optionnel) :</strong> {RECOMMENDED_MOBILE.width} × {RECOMMENDED_MOBILE.height} px (ratio {RECOMMENDED_MOBILE.ratio}).
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => setSlides((prev) => [...prev, createEmptySlide(prev.length + 1)])}
            className="inline-flex items-center gap-2 rounded-xl border border-gray-300 bg-white px-4 py-2.5 text-xs font-bold text-[#1A1C1F] hover:bg-gray-50"
          >
            <Plus className="h-4 w-4" />
            Ajouter une slide
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={handleSaveAll}
            className="inline-flex items-center gap-2 rounded-xl bg-[#75C300] px-5 py-2.5 text-xs font-black text-[#1A1C1F] shadow-xs hover:bg-[#68ad00] disabled:opacity-50"
          >
            <Save className="h-4 w-4" />
            {saving ? 'Enregistrement...' : 'Enregistrer tout'}
          </button>
        </div>
      </div>

      {slides.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-gray-300 bg-white p-12 text-center">
          <ImageIcon className="mx-auto h-10 w-10 text-gray-300" />
          <h2 className="mt-3 text-base font-black text-[#1A1C1F]">
            Aucune slide personnalisée configurée
          </h2>
          <p className="mx-auto mt-1 max-w-md text-xs text-gray-500">
            Actuellement, le slider par défaut de Tekno Store est affiché. Ajoutez votre première image plein slide ({RECOMMENDED_DESKTOP.width}×{RECOMMENDED_DESKTOP.height} px) pour la remplacer.
          </p>
          <button
            type="button"
            onClick={() => setSlides([createEmptySlide(1)])}
            className="mt-5 inline-flex items-center gap-2 rounded-full bg-[#1A1C1F] px-5 py-2.5 text-xs font-bold text-[#75C300] hover:bg-black"
          >
            <Plus className="h-4 w-4" />
            Créer ma première slide
          </button>
        </div>
      ) : (
        <div className="space-y-6">
          {slides.map((slide, idx) => {
            const dimDesktop = dimensions[`${slide.id}:image`]
            const dimMobile = dimensions[`${slide.id}:mobileImage`]
            const lowResDesktop = dimDesktop && dimDesktop.w < 1000

            return (
              <div
                key={slide.id}
                className="overflow-hidden rounded-3xl border border-gray-200 bg-white shadow-xs"
              >
                {/* En-tête de la carte slide */}
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-100 bg-gray-50/70 px-6 py-3.5">
                  <div className="flex items-center gap-3">
                    <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#1A1C1F] text-xs font-black text-[#75C300]">
                      #{idx + 1}
                    </span>
                    <span className="text-xs font-bold text-[#1A1C1F]">
                      {slide.title || 'Bannière plein écran'}
                    </span>
                    {dimDesktop && (
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                          lowResDesktop
                            ? 'bg-amber-100 text-amber-800'
                            : 'bg-emerald-100 text-emerald-800'
                        }`}
                      >
                        Mesure réelle : {dimDesktop.w} × {dimDesktop.h} px
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    <label className="flex items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-2.5 py-1 text-[11px] font-bold text-gray-700">
                      <input
                        type="checkbox"
                        checked={slide.active}
                        onChange={(e) => updateSlide(slide.id, { active: e.target.checked })}
                        className="h-3.5 w-3.5 accent-[#75C300]"
                      />
                      Active
                    </label>
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => moveSlide(idx, -1)}
                      className="rounded-lg border border-gray-200 bg-white p-1.5 text-gray-600 hover:bg-gray-100 disabled:opacity-40"
                      title="Monter"
                    >
                      <ArrowUp className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === slides.length - 1}
                      onClick={() => moveSlide(idx, 1)}
                      className="rounded-lg border border-gray-200 bg-white p-1.5 text-gray-600 hover:bg-gray-100 disabled:opacity-40"
                      title="Descendre"
                    >
                      <ArrowDown className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setSlides((prev) => prev.filter((s) => s.id !== slide.id))}
                      className="rounded-lg border border-red-100 bg-red-50 p-1.5 text-red-600 hover:bg-red-100"
                      title="Supprimer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                {/* Aperçu plein slide */}
                {slide.image && (
                  <div className="relative h-44 w-full overflow-hidden bg-[#1A1C1F] sm:h-56">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={slide.image}
                      alt={slide.title || `Slide ${idx + 1}`}
                      onLoad={(e) => {
                        const img = e.currentTarget
                        setDimensions((prev) => ({
                          ...prev,
                          [`${slide.id}:image`]: { w: img.naturalWidth, h: img.naturalHeight },
                        }))
                      }}
                      className="h-full w-full object-cover"
                    />
                    {(slide.title || slide.badge || slide.ctaLabel) && (
                      <div
                        className="absolute inset-0 flex flex-col justify-center px-6 sm:px-10"
                        style={{
                          background: `linear-gradient(90deg, rgba(0,0,0,${(slide.overlayOpacity ?? 35) / 100}) 0%, rgba(0,0,0,0.05) 100%)`,
                        }}
                      >
                        {slide.badge && (
                          <span className="w-fit rounded-full bg-[#75C300] px-3 py-0.5 text-[10px] font-black text-[#1A1C1F]">
                            {slide.badge}
                          </span>
                        )}
                        {slide.title && (
                          <p className="mt-2 max-w-lg text-lg font-black text-white sm:text-2xl">
                            {slide.title}
                          </p>
                        )}
                        {slide.subtitle && (
                          <p className="mt-1 max-w-md text-xs text-gray-200 line-clamp-2">
                            {slide.subtitle}
                          </p>
                        )}
                      </div>
                    )}
                  </div>
                )}

                {/* Champs de configuration */}
                <div className="grid gap-4 p-6 md:grid-cols-2">
                  {/* Upload Image Desktop */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-bold text-[#1A1C1F]">
                        Image plein slide (Desktop) *
                      </label>
                      <span className="rounded-md bg-blue-50 px-2 py-0.5 text-[10px] font-bold text-[#1976D2]">
                        {RECOMMENDED_DESKTOP.width} × {RECOMMENDED_DESKTOP.height} px ({RECOMMENDED_DESKTOP.ratio})
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        value={slide.image}
                        onChange={(e) => updateSlide(slide.id, { image: e.target.value })}
                        placeholder="/uploads/... ou https://..."
                        className="min-w-0 flex-1 rounded-xl border border-gray-200 bg-gray-50 px-3 py-2 text-xs font-mono outline-none focus:border-[#1976D2] focus:bg-white"
                      />
                      <label
                        title={`Mesures recommandées : ${RECOMMENDED_DESKTOP.width} × ${RECOMMENDED_DESKTOP.height} px (ratio ${RECOMMENDED_DESKTOP.ratio})`}
                        data-recommended-width={RECOMMENDED_DESKTOP.width}
                        data-recommended-height={RECOMMENDED_DESKTOP.height}
                        className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#1A1C1F] px-3.5 py-2 text-xs font-bold text-[#75C300] hover:bg-black"
                      >
                        <Upload className="h-3.5 w-3.5" />
                        <span>{uploadingKey === `${slide.id}:image` ? '...' : 'Upload'}</span>
                        <input
                          type="file"
                          accept="image/webp,image/jpeg,image/png,image/avif"
                          data-recommended-width={RECOMMENDED_DESKTOP.width}
                          data-recommended-height={RECOMMENDED_DESKTOP.height}
                          data-recommended-ratio={RECOMMENDED_DESKTOP.ratio}
                          aria-label={`Upload image desktop (${RECOMMENDED_DESKTOP.width}x${RECOMMENDED_DESKTOP.height} px)`}
                          className="hidden"
                          onChange={(e) => {
                            const f = e.target.files?.[0]
                            if (f) handleUpload(slide.id, 'image', f)
                          }}
                        />
                      </label>
                    </div>
                  </div>

                  {/* Upload Image Mobile (Optionnel) */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-bold text-[#1A1C1F]">
                        Image Mobile (optionnel)
                      </label>
                      <span className="rounded-md bg-gray-100 px-2 py-0.5 text-[10px] font-bold text-gray-600">
                        {RECOMMENDED_MOBILE.width} × {RECOMMENDED_MOBILE.height} px ({RECOMMENDED_MOBILE.ratio})
                        {dimMobile ? ` · Réel: ${dimMobile.w}×${dimMobile.h}` : ''}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        value={slide.mobileImage || ''}
                        onChange={(e) => updateSlide(slide.id, { mobileImage: e.target.value })}
                        placeholder="Laisser vide pour utiliser l'image Desktop"
                        className="min-w-0 flex-1 rounded-xl border border-gray-200 bg-gray-50 px-3 py-2 text-xs font-mono outline-none focus:border-[#1976D2] focus:bg-white"
                      />
                      <label
                        title={`Mesures recommandées mobile : ${RECOMMENDED_MOBILE.width} × ${RECOMMENDED_MOBILE.height} px (ratio ${RECOMMENDED_MOBILE.ratio})`}
                        data-recommended-width={RECOMMENDED_MOBILE.width}
                        data-recommended-height={RECOMMENDED_MOBILE.height}
                        className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-gray-200 bg-gray-100 px-3.5 py-2 text-xs font-bold text-[#1A1C1F] hover:bg-gray-200"
                      >
                        <Upload className="h-3.5 w-3.5" />
                        <span>{uploadingKey === `${slide.id}:mobileImage` ? '...' : 'Upload'}</span>
                        <input
                          type="file"
                          accept="image/webp,image/jpeg,image/png,image/avif"
                          data-recommended-width={RECOMMENDED_MOBILE.width}
                          data-recommended-height={RECOMMENDED_MOBILE.height}
                          data-recommended-ratio={RECOMMENDED_MOBILE.ratio}
                          aria-label={`Upload image mobile (${RECOMMENDED_MOBILE.width}x${RECOMMENDED_MOBILE.height} px)`}
                          className="hidden"
                          onChange={(e) => {
                            const f = e.target.files?.[0]
                            if (f) handleUpload(slide.id, 'mobileImage', f)
                          }}
                        />
                      </label>
                    </div>
                    {slide.mobileImage && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={slide.mobileImage}
                        alt=""
                        className="hidden"
                        onLoad={(e) => {
                          const img = e.currentTarget
                          setDimensions((prev) => ({
                            ...prev,
                            [`${slide.id}:mobileImage`]: { w: img.naturalWidth, h: img.naturalHeight },
                          }))
                        }}
                      />
                    )}
                  </div>

                  {/* Lien de destination */}
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-gray-700">
                      Lien au clic (ex: /products?category=Smartphones)
                    </label>
                    <input
                      type="text"
                      value={slide.ctaHref || ''}
                      onChange={(e) => updateSlide(slide.id, { ctaHref: e.target.value })}
                      placeholder="/products"
                      className="w-full rounded-xl border border-gray-200 bg-gray-50 px-3 py-2 text-xs outline-none focus:border-[#1976D2] focus:bg-white"
                    />
                  </div>

                  {/* Texte bouton (optionnel) */}
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-gray-700">
                      Texte du bouton (laisser vide si image seule)
                    </label>
                    <input
                      type="text"
                      value={slide.ctaLabel || ''}
                      onChange={(e) => updateSlide(slide.id, { ctaLabel: e.target.value })}
                      placeholder="Ex: Découvrir les offres"
                      className="w-full rounded-xl border border-gray-200 bg-gray-50 px-3 py-2 text-xs outline-none focus:border-[#1976D2] focus:bg-white"
                    />
                  </div>

                  {/* Titre & Badge optionnels */}
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-gray-700">
                      Titre sur la slide (optionnel)
                    </label>
                    <input
                      type="text"
                      value={slide.title || ''}
                      onChange={(e) => updateSlide(slide.id, { title: e.target.value })}
                      placeholder="Laisser vide pour afficher uniquement l'image"
                      className="w-full rounded-xl border border-gray-200 bg-gray-50 px-3 py-2 text-xs outline-none focus:border-[#1976D2] focus:bg-white"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label className="text-xs font-bold text-gray-700">Badge (optionnel)</label>
                      <input
                        type="text"
                        value={slide.badge || ''}
                        onChange={(e) => updateSlide(slide.id, { badge: e.target.value })}
                        placeholder="Ex: Promo -20%"
                        className="w-full rounded-xl border border-gray-200 bg-gray-50 px-3 py-2 text-xs outline-none focus:border-[#1976D2] focus:bg-white"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-xs font-bold text-gray-700">
                        Assombrissement ({slide.overlayOpacity ?? 35}%)
                      </label>
                      <input
                        type="range"
                        min={0}
                        max={80}
                        value={slide.overlayOpacity ?? 35}
                        onChange={(e) =>
                          updateSlide(slide.id, { overlayOpacity: Number(e.target.value) })
                        }
                        className="mt-2 w-full accent-[#75C300]"
                      />
                    </div>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
