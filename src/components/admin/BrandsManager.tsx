'use client'

import { useState } from 'react'
import Link from 'next/link'
import {
  Plus,
  RefreshCw,
  Upload,
  Trash2,
  Save,
  CheckCircle2,
  AlertCircle,
  ExternalLink,
  Award,
  Search,
} from 'lucide-react'
import {
  upsertBrandAction,
  deleteBrandAction,
  syncBrandsFromCatalogAction,
} from '@/lib/actions/brands'

interface BrandRow {
  id: string
  name: string
  slug: string
  logo: string | null
  description: string | null
  displayOrder: number
  active: boolean
  productCount: number
}

export default function BrandsManager({
  initialBrands,
  locale,
}: {
  initialBrands: BrandRow[]
  locale: string
}) {
  const [brands, setBrands] = useState<BrandRow[]>(initialBrands)
  const [search, setSearch] = useState('')
  const [savingId, setSavingId] = useState<string | null>(null)
  const [syncing, setSyncing] = useState(false)
  const [toast, setToast] = useState<{ type: 'success' | 'error'; text: string } | null>(null)

  const [newName, setNewName] = useState('')
  const [newDesc, setNewDesc] = useState('')
  const [newLogo, setNewLogo] = useState('')
  const [adding, setAdding] = useState(false)

  const notify = (type: 'success' | 'error', text: string) => {
    setToast({ type, text })
    setTimeout(() => setToast(null), 4000)
  }

  const updateLocal = (id: string, patch: Partial<BrandRow>) => {
    setBrands((prev) => prev.map((b) => (b.id === id ? { ...b, ...patch } : b)))
  }

  const handleSave = async (brand: BrandRow) => {
    setSavingId(brand.id)
    const res = await upsertBrandAction({
      id: brand.id,
      name: brand.name,
      logo: brand.logo,
      description: brand.description,
      displayOrder: brand.displayOrder,
      active: brand.active,
    })
    setSavingId(null)
    if (res.success) {
      notify('success', `Marque "${brand.name}" enregistrée.`)
    } else {
      notify('error', res.error || 'Erreur lors de la sauvegarde.')
    }
  }

  const handleUploadLogo = async (brandId: string | 'NEW', file: File) => {
    try {
      const fd = new FormData()
      fd.append('file', file)
      const res = await fetch('/api/upload', { method: 'POST', body: fd })
      const data = await res.json()
      if (!res.ok || !data.url) {
        notify('error', data.error || 'Échec de l’upload du logo.')
        return
      }
      if (brandId === 'NEW') {
        setNewLogo(data.url)
      } else {
        updateLocal(brandId, { logo: data.url })
      }
      notify('success', 'Logo téléversé, cliquez sur Enregistrer pour valider.')
    } catch {
      notify('error', 'Erreur réseau lors de l’upload.')
    }
  }

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!newName.trim()) return
    setAdding(true)
    const res = await upsertBrandAction({
      name: newName.trim(),
      description: newDesc.trim() || null,
      logo: newLogo.trim() || null,
      displayOrder: brands.length + 1,
      active: true,
    })
    setAdding(false)
    if (res.success && res.brand) {
      setBrands((prev) => [...prev, { ...res.brand!, productCount: 0 }])
      setNewName('')
      setNewDesc('')
      setNewLogo('')
      notify('success', `Marque "${res.brand.name}" ajoutée.`)
    } else {
      notify('error', res.error || 'Impossible d’ajouter la marque.')
    }
  }

  const handleDelete = async (brand: BrandRow) => {
    const res = await deleteBrandAction(brand.id)
    if (res.success) {
      setBrands((prev) => prev.filter((b) => b.id !== brand.id))
      notify('success', `Marque "${brand.name}" supprimée.`)
    } else {
      notify('error', res.error || 'Erreur lors de la suppression.')
    }
  }

  const handleSync = async () => {
    setSyncing(true)
    const res = await syncBrandsFromCatalogAction()
    setSyncing(false)
    if (res.success) {
      notify('success', `${res.added} nouvelle(s) marque(s) importée(s) depuis le catalogue.`)
      window.location.reload()
    } else {
      notify('error', res.error || 'Erreur de synchronisation.')
    }
  }

  const filtered = brands.filter((b) =>
    b.name.toLowerCase().includes(search.trim().toLowerCase())
  )

  return (
    <div className="space-y-8">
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

      {/* Formulaire d'ajout + Sync */}
      <div className="rounded-3xl border border-gray-200 bg-white p-6 shadow-xs">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-sm font-black uppercase tracking-wider text-[#1A1C1F]">
            Ajouter une marque
          </h2>
          <button
            type="button"
            onClick={handleSync}
            disabled={syncing}
            className="inline-flex items-center gap-2 rounded-xl border border-gray-200 bg-gray-50 px-4 py-2 text-xs font-bold text-[#1A1C1F] hover:bg-gray-100 disabled:opacity-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${syncing ? 'animate-spin' : ''}`} />
            Synchroniser depuis les produits
          </button>
        </div>

        <form onSubmit={handleAdd} className="grid gap-4 sm:grid-cols-4">
          <input
            type="text"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="Nom (ex: Apple, Anker...)"
            required
            className="rounded-xl border border-gray-200 bg-gray-50 px-3.5 py-2.5 text-xs font-semibold outline-none focus:border-[#1976D2] focus:bg-white"
          />
          <input
            type="text"
            value={newDesc}
            onChange={(e) => setNewDesc(e.target.value)}
            placeholder="Sous-titre (ex: iPhone, Mac & iPad)"
            className="rounded-xl border border-gray-200 bg-gray-50 px-3.5 py-2.5 text-xs outline-none focus:border-[#1976D2] focus:bg-white"
          />
          <div className="flex items-center gap-2">
            <input
              type="text"
              value={newLogo}
              onChange={(e) => setNewLogo(e.target.value)}
              placeholder="URL du logo (/uploads/brands/...)"
              className="min-w-0 flex-1 rounded-xl border border-gray-200 bg-gray-50 px-3 py-2.5 text-xs outline-none focus:border-[#1976D2] focus:bg-white"
            />
            <label className="cursor-pointer rounded-xl border border-gray-200 bg-gray-100 p-2.5 text-gray-700 hover:bg-gray-200" title="Téléverser un logo">
              <Upload className="h-4 w-4" />
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0]
                  if (f) handleUploadLogo('NEW', f)
                }}
              />
            </label>
          </div>
          <button
            type="submit"
            disabled={adding}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#75C300] px-4 py-2.5 text-xs font-black text-[#1A1C1F] hover:bg-[#68ad00] disabled:opacity-50"
          >
            <Plus className="h-4 w-4" />
            Ajouter la marque
          </button>
        </form>
      </div>

      {/* Filtre recherche */}
      <div className="flex items-center justify-between gap-4">
        <div className="relative max-w-sm flex-1">
          <Search className="pointer-events-none absolute start-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Rechercher une marque..."
            className="w-full rounded-xl border border-gray-200 bg-white py-2.5 ps-10 pe-4 text-xs outline-none focus:border-[#1976D2]"
          />
        </div>
        <span className="text-xs font-bold text-gray-500">{filtered.length} marque(s)</span>
      </div>

      {/* Grille des marques */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {filtered.map((brand) => (
          <div
            key={brand.id}
            className="flex flex-col justify-between rounded-2xl border border-gray-200 bg-white p-5 shadow-xs"
          >
            <div>
              <div className="flex items-center gap-3.5">
                <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-gray-100 bg-gray-50 p-2">
                  {brand.logo ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={brand.logo}
                      alt={brand.name}
                      className="h-full w-full object-contain"
                    />
                  ) : (
                    <Award className="h-6 w-6 text-gray-300" />
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <input
                    type="text"
                    value={brand.name}
                    onChange={(e) => updateLocal(brand.id, { name: e.target.value })}
                    className="w-full truncate bg-transparent text-sm font-black text-[#1A1C1F] outline-none focus:underline"
                  />
                  <Link
                    href={`/${locale}/admin/products?search=${encodeURIComponent(brand.name)}`}
                    className="mt-0.5 inline-flex items-center gap-1 text-[11px] font-bold text-[#1976D2] hover:underline"
                  >
                    <span>{brand.productCount} produit(s)</span>
                    <ExternalLink className="h-3 w-3" />
                  </Link>
                </div>
                <label className="flex items-center gap-1.5 text-[11px] font-bold text-gray-600">
                  <input
                    type="checkbox"
                    checked={brand.active}
                    onChange={(e) => updateLocal(brand.id, { active: e.target.checked })}
                    className="h-4 w-4 accent-[#75C300]"
                  />
                  Active
                </label>
              </div>

              <div className="mt-4 space-y-2.5">
                <input
                  type="text"
                  value={brand.description || ''}
                  onChange={(e) => updateLocal(brand.id, { description: e.target.value })}
                  placeholder="Sous-titre / gammes..."
                  className="w-full rounded-xl border border-gray-200 bg-gray-50 px-3 py-2 text-xs outline-none focus:border-[#1976D2] focus:bg-white"
                />

                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={brand.logo || ''}
                    onChange={(e) => updateLocal(brand.id, { logo: e.target.value })}
                    placeholder="URL logo (/uploads/brands/...)"
                    className="min-w-0 flex-1 rounded-xl border border-gray-200 bg-gray-50 px-3 py-2 font-mono text-[11px] outline-none focus:border-[#1976D2] focus:bg-white"
                  />
                  <label
                    className="cursor-pointer rounded-xl border border-gray-200 bg-gray-50 p-2 text-gray-700 hover:bg-gray-100"
                    title="Téléverser un logo"
                  >
                    <Upload className="h-3.5 w-3.5" />
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0]
                        if (f) handleUploadLogo(brand.id, f)
                      }}
                    />
                  </label>
                </div>
              </div>
            </div>

            <div className="mt-4 flex items-center justify-between gap-2 border-t border-gray-100 pt-3">
              <div className="flex items-center gap-1.5">
                <span className="text-[10px] font-bold uppercase text-gray-400">Ordre</span>
                <input
                  type="number"
                  value={brand.displayOrder}
                  onChange={(e) =>
                    updateLocal(brand.id, { displayOrder: Number(e.target.value) || 0 })
                  }
                  className="w-16 rounded-lg border border-gray-200 bg-gray-50 px-2 py-1 text-xs font-bold outline-none"
                />
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleDelete(brand)}
                  className="rounded-xl border border-red-100 bg-red-50 p-2 text-red-600 hover:bg-red-100"
                  title="Supprimer"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  disabled={savingId === brand.id}
                  onClick={() => handleSave(brand)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#1A1C1F] px-3.5 py-2 text-xs font-bold text-[#75C300] hover:bg-black disabled:opacity-50"
                >
                  <Save className="h-3.5 w-3.5" />
                  {savingId === brand.id ? '...' : 'Enregistrer'}
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
