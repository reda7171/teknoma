'use client'

import { useState, useEffect, useRef } from 'react'
import { Link } from '@/i18n/routing'
import { Search, Loader2, ArrowUpRight, X } from 'lucide-react'

interface SearchSuggestion {
  id: string
  title: string
  author: string
  price: number
  inStock: boolean
  image: string
  category?: string | null
}

export default function HeaderSearchBar({
  locale,
  placeholder,
  searchButtonLabel,
  variant = 'desktop',
  onNavigate,
}: {
  locale: string
  placeholder: string
  searchButtonLabel: string
  variant?: 'desktop' | 'mobile'
  onNavigate?: () => void
}) {
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<SearchSuggestion[]>([])
  const [loading, setLoading] = useState(false)
  const [open, setOpen] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false)
      }
    }
    document.addEventListener('mousedown', handleOutside)
    return () => document.removeEventListener('mousedown', handleOutside)
  }, [])

  useEffect(() => {
    const trimmed = query.trim()
    if (trimmed.length < 2) {
      setResults([])
      setLoading(false)
      return
    }

    const controller = new AbortController()
    const timer = setTimeout(async () => {
      setLoading(true)
      try {
        const res = await fetch(
          `/api/storefront/v1/catalog?locale=${encodeURIComponent(locale)}&search=${encodeURIComponent(trimmed)}&limit=6`,
          { signal: controller.signal }
        )
        if (!res.ok) return
        const data = await res.json()
        setResults(Array.isArray(data.books) ? data.books : [])
        setOpen(true)
      } catch (err: any) {
        if (err?.name !== 'AbortError') {
          setResults([])
        }
      } finally {
        setLoading(false)
      }
    }, 220)

    return () => {
      clearTimeout(timer)
      controller.abort()
    }
  }, [query, locale])

  const trimmed = query.trim()
  const showDropdown = open && trimmed.length >= 2

  return (
    <div
      ref={containerRef}
      className={variant === 'desktop' ? 'relative hidden w-full max-w-lg md:block' : 'relative w-full'}
    >
      <form
        action={'/' + locale + '/products'}
        onSubmit={() => {
          setOpen(false)
          onNavigate?.()
        }}
        className={
          variant === 'desktop'
            ? 'flex w-full items-center rounded-full border border-gray-200 bg-gray-50/80 px-2 py-1 transition focus-within:border-[#1976D2] focus-within:bg-white focus-within:shadow-sm'
            : 'flex w-full items-center rounded-full border border-gray-200 bg-gray-50 px-3 py-1.5 focus-within:border-[#1976D2] focus-within:bg-white'
        }
      >
        <input
          name="search"
          type="text"
          autoComplete="off"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value)
            if (e.target.value.trim().length >= 2) setOpen(true)
          }}
          onFocus={() => {
            if (trimmed.length >= 2) setOpen(true)
          }}
          onKeyDown={(e) => {
            if (e.key === 'Escape') setOpen(false)
          }}
          aria-label={placeholder}
          placeholder={placeholder}
          className={
            variant === 'desktop'
              ? 'min-w-0 flex-1 bg-transparent px-3 py-1.5 text-xs text-[#1A1C1F] outline-none placeholder:text-gray-400'
              : 'min-w-0 flex-1 bg-transparent text-xs text-[#1A1C1F] outline-none placeholder:text-gray-400'
          }
        />

        {query && (
          <button
            type="button"
            onClick={() => {
              setQuery('')
              setResults([])
              setOpen(false)
            }}
            aria-label="Effacer"
            className="me-1 rounded-full p-1 text-gray-400 hover:bg-gray-200/70 hover:text-[#1A1C1F]"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        )}

        <button
          type="submit"
          aria-label={searchButtonLabel}
          className={
            variant === 'desktop'
              ? 'flex items-center gap-1.5 rounded-full bg-[#75C300] px-4 py-1.5 text-xs font-bold text-[#1A1C1F] hover:bg-[#68ad00] transition active:scale-95 cursor-pointer'
              : 'rounded-full bg-[#75C300] p-1.5 text-[#1A1C1F] hover:bg-[#68ad00]'
          }
        >
          <Search className="h-3.5 w-3.5" />
          {variant === 'desktop' && (
            <span className="hidden lg:inline">{searchButtonLabel}</span>
          )}
        </button>
      </form>

      {/* Liste déroulante de suggestions */}
      {showDropdown && (
        <div className="absolute inset-x-0 top-full z-[120] mt-2 overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-2xl">
          {loading ? (
            <div className="flex items-center justify-center gap-2 px-4 py-5 text-xs text-gray-500">
              <Loader2 className="h-4 w-4 animate-spin text-[#1976D2]" />
              <span>
                {locale === 'ar' ? 'جاري البحث...' : locale === 'en' ? 'Searching...' : 'Recherche en cours...'}
              </span>
            </div>
          ) : results.length > 0 ? (
            <>
              <ul className="divide-y divide-gray-100 max-h-80 overflow-y-auto">
                {results.map((item) => (
                  <li key={item.id}>
                    <Link
                      href={`/products/${item.id}`}
                      onClick={() => {
                        setOpen(false)
                        onNavigate?.()
                      }}
                      className="flex items-center gap-3 px-4 py-2.5 transition-colors hover:bg-gray-50"
                    >
                      <div className="h-11 w-11 shrink-0 overflow-hidden rounded-xl border border-gray-100 bg-gray-50 p-1">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={item.image || '/book-placeholder.png'}
                          alt={item.title}
                          className="h-full w-full object-contain"
                        />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-xs font-bold text-[#1A1C1F]">{item.title}</p>
                        <p className="mt-0.5 truncate text-[11px] text-gray-500">
                          {item.author}
                          {item.category ? ` · ${item.category}` : ''}
                        </p>
                      </div>
                      <div className="shrink-0 text-end">
                        <p className="text-xs font-black text-[#1976D2]">
                          {item.price.toLocaleString('fr-FR')} DH
                        </p>
                        <p className={`text-[10px] font-semibold ${item.inStock ? 'text-[#4e8200]' : 'text-gray-400'}`}>
                          {item.inStock
                            ? locale === 'ar'
                              ? 'متوفر'
                              : locale === 'en'
                                ? 'In stock'
                                : 'En stock'
                            : locale === 'ar'
                              ? 'نفد'
                              : locale === 'en'
                                ? 'Out'
                                : 'Rupture'}
                        </p>
                      </div>
                    </Link>
                  </li>
                ))}
              </ul>
              <Link
                href={`/products?search=${encodeURIComponent(trimmed)}`}
                onClick={() => {
                  setOpen(false)
                  onNavigate?.()
                }}
                className="flex items-center justify-center gap-1.5 border-t border-gray-100 bg-gray-50 px-4 py-2.5 text-xs font-bold text-[#1976D2] hover:bg-blue-50"
              >
                <span>
                  {locale === 'ar'
                    ? `عرض كل النتائج لـ "${trimmed}"`
                    : locale === 'en'
                      ? `View all results for "${trimmed}"`
                      : `Voir tous les résultats pour « ${trimmed} »`}
                </span>
                <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            </>
          ) : (
            <div className="px-4 py-5 text-center text-xs text-gray-500">
              {locale === 'ar'
                ? `لم يتم العثور على منتجات لـ "${trimmed}"`
                : locale === 'en'
                  ? `No products found for "${trimmed}"`
                  : `Aucun produit trouvé pour « ${trimmed} »`}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
