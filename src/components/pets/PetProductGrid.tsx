'use client'

import { useState, useMemo } from 'react'
import { Cpu, Search, ChevronLeft, ChevronRight, X } from 'lucide-react'
import ProductCard from './ProductCard'

interface Product {
  id: string
  title: string
  titleFr?: string | null
  titleEn?: string | null
  author: string
  price: number
  image: string
  stock: number
  category?: string | null
}

interface PetProductGridProps {
  products: Product[]
  locale: string
  allLabel: string
  viewAllLabel: string
  emptyTitle: string
  emptyText: string
}

const PAGE_SIZE = 12 // 3 lignes x 4 colonnes sur desktop

const TABS = [
  { key: 'ALL', labelFr: 'Tous les produits', labelEn: 'All Products', labelAr: 'الكل' },
  { key: 'Smartphones', labelFr: 'Smartphones', labelEn: 'Smartphones', labelAr: 'الهواتف الذكية' },
  { key: 'PC Portables', labelFr: 'PC Portables', labelEn: 'Laptops', labelAr: 'حواسيب محمولة' },
  { key: 'Mac', labelFr: 'Mac & Apple', labelEn: 'Mac & Apple', labelAr: 'ماك وآبل' },
  { key: 'Accessoires', labelFr: 'Accessoires', labelEn: 'Accessories', labelAr: 'الإكسسوارات' },
  { key: 'Audio', labelFr: 'Audio & Casques', labelEn: 'Audio', labelAr: 'صوتيات' },
  { key: 'Stockage', labelFr: 'Stockage & SSD', labelEn: 'Storage', labelAr: 'وحدات تخزين' }
]

export default function PetProductGrid({
  products,
  locale,
  emptyTitle,
  emptyText
}: PetProductGridProps) {
  const [activeTab, setActiveTab] = useState('ALL')
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedBrand, setSelectedBrand] = useState('ALL')
  const [sortBy, setSortBy] = useState<'recent' | 'price-asc' | 'price-desc' | 'stock'>('recent')
  const [page, setPage] = useState(1)

  const brands = useMemo(() => {
    const set = new Set<string>()
    for (const p of products) {
      if (p.author && p.author.trim()) set.add(p.author.trim())
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b))
  }, [products])

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    const list = products.filter((p) => {
      if (activeTab !== 'ALL') {
        const cat = (p.category || '').toLowerCase()
        const tabLower = activeTab.toLowerCase()
        if (!cat.includes(tabLower) && !(p.title || '').toLowerCase().includes(tabLower)) {
          return false
        }
      }
      if (selectedBrand !== 'ALL' && p.author.trim() !== selectedBrand) {
        return false
      }
      if (q) {
        const hay = `${p.title} ${p.titleFr || ''} ${p.titleEn || ''} ${p.author} ${p.category || ''}`.toLowerCase()
        if (!hay.includes(q)) return false
      }
      return true
    })

    if (sortBy === 'price-asc') return [...list].sort((a, b) => a.price - b.price)
    if (sortBy === 'price-desc') return [...list].sort((a, b) => b.price - a.price)
    if (sortBy === 'stock') return [...list].sort((a, b) => b.stock - a.stock)
    return list
  }, [products, activeTab, selectedBrand, searchQuery, sortBy])

  const totalPages = Math.max(1, Math.ceil(filteredProducts.length / PAGE_SIZE))
  const safePage = Math.min(page, totalPages)
  const paginatedProducts = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE
    return filteredProducts.slice(start, start + PAGE_SIZE)
  }, [filteredProducts, safePage])

  const hasActiveFilters = activeTab !== 'ALL' || selectedBrand !== 'ALL' || searchQuery.trim() !== '' || sortBy !== 'recent'

  const resetFilters = () => {
    setActiveTab('ALL')
    setSelectedBrand('ALL')
    setSearchQuery('')
    setSortBy('recent')
    setPage(1)
  }

  return (
    <div className="mt-6 space-y-6">
      {/* Onglets catégories */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
        {TABS.map((tab) => {
          const label = locale === 'ar' ? tab.labelAr : locale === 'en' ? tab.labelEn : tab.labelFr
          const isActive = activeTab === tab.key
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => {
                setActiveTab(tab.key)
                setPage(1)
              }}
              className={`rounded-full px-5 py-2.5 text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
                isActive
                  ? 'bg-[#1A1C1F] text-[#75C300] shadow-sm'
                  : 'bg-white border border-gray-200 text-gray-700 hover:border-[#1976D2] hover:text-[#1976D2]'
              }`}
            >
              {label}
            </button>
          )
        })}
      </div>

      {/* Barre de filtres (recherche, marque, tri) */}
      <div className="flex flex-col gap-3 rounded-2xl border border-gray-200 bg-white p-3.5 shadow-xs sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute start-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value)
              setPage(1)
            }}
            placeholder={
              locale === 'ar'
                ? 'ابحث عن هاتف، ماركة...'
                : locale === 'en'
                  ? 'Filter by name or brand...'
                  : 'Filtrer par nom ou marque...'
            }
            className="w-full rounded-xl border border-gray-200 bg-gray-50 py-2 ps-10 pe-3 text-xs text-[#1A1C1F] outline-none focus:border-[#1976D2] focus:bg-white"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={selectedBrand}
            onChange={(e) => {
              setSelectedBrand(e.target.value)
              setPage(1)
            }}
            aria-label={locale === 'ar' ? 'الماركة' : locale === 'en' ? 'Brand' : 'Marque'}
            className="rounded-xl border border-gray-200 bg-gray-50 px-3 py-2 text-xs font-semibold text-[#1A1C1F] outline-none focus:border-[#1976D2]"
          >
            <option value="ALL">
              {locale === 'ar' ? 'كل الماركات' : locale === 'en' ? 'All brands' : 'Toutes les marques'}
            </option>
            {brands.map((b) => (
              <option key={b} value={b}>
                {b}
              </option>
            ))}
          </select>

          <select
            value={sortBy}
            onChange={(e) => {
              setSortBy(e.target.value as typeof sortBy)
              setPage(1)
            }}
            aria-label={locale === 'ar' ? 'ترتيب' : locale === 'en' ? 'Sort' : 'Trier'}
            className="rounded-xl border border-gray-200 bg-gray-50 px-3 py-2 text-xs font-semibold text-[#1A1C1F] outline-none focus:border-[#1976D2]"
          >
            <option value="recent">
              {locale === 'ar' ? 'الأحدث' : locale === 'en' ? 'Newest' : 'Nouveautés'}
            </option>
            <option value="price-asc">
              {locale === 'ar' ? 'السعر: من الأقل' : locale === 'en' ? 'Price: Low to High' : 'Prix croissant'}
            </option>
            <option value="price-desc">
              {locale === 'ar' ? 'السعر: من الأعلى' : locale === 'en' ? 'Price: High to Low' : 'Prix décroissant'}
            </option>
            <option value="stock">
              {locale === 'ar' ? 'المتوفر أولاً' : locale === 'en' ? 'In stock first' : 'En stock d’abord'}
            </option>
          </select>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-1 rounded-xl border border-gray-200 bg-white px-3 py-2 text-xs font-bold text-gray-600 hover:bg-gray-100"
            >
              <X className="h-3.5 w-3.5" />
              <span>{locale === 'ar' ? 'إعادة' : locale === 'en' ? 'Reset' : 'Réinitialiser'}</span>
            </button>
          )}
        </div>
      </div>

      {/* Grille de 3 lignes (12 produits par page) */}
      {paginatedProducts.length > 0 ? (
        <>
          <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
            {paginatedProducts.map((product) => (
              <ProductCard key={product.id} product={product} locale={locale} />
            ))}
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex flex-wrap items-center justify-between gap-4 border-t border-gray-200 pt-6">
              <p className="text-xs font-medium text-gray-500">
                {locale === 'ar'
                  ? `صفحة ${safePage} من ${totalPages} (${filteredProducts.length} منتج)`
                  : locale === 'en'
                    ? `Page ${safePage} of ${totalPages} (${filteredProducts.length} products)`
                    : `Page ${safePage} sur ${totalPages} (${filteredProducts.length} produits)`}
              </p>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={safePage <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  aria-label="Page précédente"
                  className="flex h-9 w-9 items-center justify-center rounded-xl border border-gray-200 bg-white text-[#1A1C1F] transition hover:border-[#1976D2] disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <ChevronLeft className="h-4 w-4 rtl:rotate-180" />
                </button>

                {Array.from({ length: totalPages }, (_, idx) => idx + 1)
                  .filter((p) => p === 1 || p === totalPages || Math.abs(p - safePage) <= 1)
                  .map((p, idx, arr) => {
                    const prev = arr[idx - 1]
                    const showEllipsis = prev && p - prev > 1
                    return (
                      <span key={p} className="flex items-center gap-1.5">
                        {showEllipsis && <span className="px-1 text-xs text-gray-400">…</span>}
                        <button
                          type="button"
                          onClick={() => setPage(p)}
                          aria-current={p === safePage ? 'page' : undefined}
                          className={`flex h-9 min-w-9 items-center justify-center rounded-xl px-2.5 text-xs font-bold transition ${
                            p === safePage
                              ? 'bg-[#1A1C1F] text-[#75C300]'
                              : 'border border-gray-200 bg-white text-gray-700 hover:border-[#1976D2] hover:text-[#1976D2]'
                          }`}
                        >
                          {p}
                        </button>
                      </span>
                    )
                  })}

                <button
                  type="button"
                  disabled={safePage >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  aria-label="Page suivante"
                  className="flex h-9 w-9 items-center justify-center rounded-xl border border-gray-200 bg-white text-[#1A1C1F] transition hover:border-[#1976D2] disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <ChevronRight className="h-4 w-4 rtl:rotate-180" />
                </button>
              </div>
            </div>
          )}
        </>
      ) : (
        <div className="rounded-2xl border border-dashed border-gray-300 bg-white px-6 py-12 text-center">
          <Cpu className="mx-auto mb-3 h-8 w-8 text-[#1976D2]" />
          <h3 className="text-base font-bold text-[#1A1C1F]">{emptyTitle}</h3>
          <p className="mx-auto mt-2 max-w-md text-xs leading-6 text-gray-500">{emptyText}</p>
        </div>
      )}
    </div>
  )
}
