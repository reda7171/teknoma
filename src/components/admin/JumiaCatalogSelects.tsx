'use client'

import { useState, useEffect, useCallback, useMemo } from 'react'
import { RefreshCw, ChevronLeft, ChevronRight, AlertCircle, Tag, FolderTree } from 'lucide-react'

export interface JumiaCatalogValue {
    brandCode: number | null
    brandName: string
    categoryCode: number | null
    categoryName: string
}

interface CatalogOption {
    code: number
    name: string
    attributeSetName?: string
}

interface JumiaCatalogSelectsProps {
    initialBrandCode?: number | null
    initialBrandName?: string | null
    initialCategoryCode?: number | null
    initialCategoryName?: string | null
    allowDefaultOption?: boolean
    onChange?: (val: JumiaCatalogValue) => void
}

export default function JumiaCatalogSelects({
    initialBrandCode = null,
    initialBrandName = '',
    initialCategoryCode = null,
    initialCategoryName = '',
    allowDefaultOption = true,
    onChange,
}: JumiaCatalogSelectsProps) {
    const [brandCode, setBrandCode] = useState<number | null>(initialBrandCode ?? null)
    const [brandName, setBrandName] = useState<string>(initialBrandName || '')
    const [categoryCode, setCategoryCode] = useState<number | null>(initialCategoryCode ?? null)
    const [categoryName, setCategoryName] = useState<string>(initialCategoryName || '')

    const [brands, setBrands] = useState<CatalogOption[]>([])
    const [brandPage, setBrandPage] = useState<number>(1)
    const [brandTotalPages, setBrandTotalPages] = useState<number>(1)
    const [brandFilter, setBrandFilter] = useState<string>('')
    const [loadingBrands, setLoadingBrands] = useState<boolean>(false)

    const [categories, setCategories] = useState<CatalogOption[]>([])
    const [catPage, setCatPage] = useState<number>(1)
    const [catSize, setCatSize] = useState<number>(100)
    const [catTotalPages, setCatTotalPages] = useState<number>(1)
    const [attributeSetName, setAttributeSetName] = useState<string>('')
    const [catFilter, setCatFilter] = useState<string>('')
    const [loadingCats, setLoadingCats] = useState<boolean>(false)

    const [apiWarning, setApiWarning] = useState<string | null>(null)

    useEffect(() => {
        setBrandCode(initialBrandCode ?? null)
        setBrandName(initialBrandName || '')
    }, [initialBrandCode, initialBrandName])

    useEffect(() => {
        setCategoryCode(initialCategoryCode ?? null)
        setCategoryName(initialCategoryName || '')
    }, [initialCategoryCode, initialCategoryName])

    const emitChange = useCallback(
        (next: JumiaCatalogValue) => {
            onChange?.(next)
        },
        [onChange]
    )

    const fetchBrands = useCallback(async (pageToLoad: number) => {
        setLoadingBrands(true)
        try {
            const res = await fetch(`/api/admin/jumia/catalog?type=brands&page=${pageToLoad}`)
            const data = await res.json()
            if (data.success) {
                setBrands(data.brands || [])
                setBrandPage(Number(data.page?.current) || pageToLoad)
                setBrandTotalPages(Number(data.page?.totalOfPages) || 1)
                setApiWarning(null)
            } else if (data.error) {
                setApiWarning(data.error)
            }
        } catch {
            setApiWarning("Erreur réseau lors du chargement des marques Jumia.")
        } finally {
            setLoadingBrands(false)
        }
    }, [])

    const fetchCategories = useCallback(async (pageToLoad: number, sizeToLoad: number, attrSet: string) => {
        setLoadingCats(true)
        try {
            const params = new URLSearchParams({
                type: 'categories',
                page: String(pageToLoad),
                size: String(sizeToLoad),
            })
            if (attrSet.trim()) {
                params.set('attributeSetName', attrSet.trim())
            }
            const res = await fetch(`/api/admin/jumia/catalog?${params.toString()}`)
            const data = await res.json()
            if (data.success) {
                setCategories(data.categories || [])
                setCatPage(Number(data.page?.current) || pageToLoad)
                setCatTotalPages(Number(data.page?.totalOfPages) || 1)
                setApiWarning(null)
            } else if (data.error) {
                setApiWarning(data.error)
            }
        } catch {
            setApiWarning("Erreur réseau lors du chargement des catégories Jumia.")
        } finally {
            setLoadingCats(false)
        }
    }, [])

    useEffect(() => {
        fetchBrands(1)
        fetchCategories(1, 100, '')
    }, [fetchBrands, fetchCategories])

    const brandOptions = useMemo(() => {
        const map = new Map<number, CatalogOption>()
        if (brandCode && brandName) {
            map.set(brandCode, { code: brandCode, name: brandName })
        }
        for (const b of brands) {
            if (!map.has(b.code)) map.set(b.code, b)
        }
        const all = Array.from(map.values())
        const q = brandFilter.trim().toLowerCase()
        if (!q) return all
        return all.filter(
            (b) => b.name.toLowerCase().includes(q) || String(b.code).includes(q) || b.code === brandCode
        )
    }, [brands, brandCode, brandName, brandFilter])

    const categoryOptions = useMemo(() => {
        const map = new Map<number, CatalogOption>()
        if (categoryCode && categoryName) {
            map.set(categoryCode, { code: categoryCode, name: categoryName })
        }
        for (const c of categories) {
            if (!map.has(c.code)) map.set(c.code, c)
        }
        const all = Array.from(map.values())
        const q = catFilter.trim().toLowerCase()
        if (!q) return all
        return all.filter(
            (c) => c.name.toLowerCase().includes(q) || String(c.code).includes(q) || c.code === categoryCode
        )
    }, [categories, categoryCode, categoryName, catFilter])

    const selectedBrandValue = brandCode ? `${brandCode}::${brandName}` : ''
    const selectedCategoryValue = categoryCode ? `${categoryCode}::${categoryName}` : ''

    const handleBrandSelect = (rawVal: string) => {
        if (!rawVal) {
            setBrandCode(null)
            setBrandName('')
            emitChange({ brandCode: null, brandName: '', categoryCode, categoryName })
            return
        }
        const sepIdx = rawVal.indexOf('::')
        const code = Number(rawVal.slice(0, sepIdx))
        const name = rawVal.slice(sepIdx + 2)
        if (!Number.isNaN(code)) {
            setBrandCode(code)
            setBrandName(name)
            emitChange({ brandCode: code, brandName: name, categoryCode, categoryName })
        }
    }

    const handleCategorySelect = (rawVal: string) => {
        if (!rawVal) {
            setCategoryCode(null)
            setCategoryName('')
            emitChange({ brandCode, brandName, categoryCode: null, categoryName: '' })
            return
        }
        const sepIdx = rawVal.indexOf('::')
        const code = Number(rawVal.slice(0, sepIdx))
        const name = rawVal.slice(sepIdx + 2)
        if (!Number.isNaN(code)) {
            setCategoryCode(code)
            setCategoryName(name)
            emitChange({ brandCode, brandName, categoryCode: code, categoryName: name })
        }
    }

    return (
        <div className="rounded-2xl border border-orange-200 bg-orange-50/40 p-4 sm:p-5 space-y-4">
            {/* Champs cachés pour la soumission des formulaires */}
            <input type="hidden" name="jumiaBrandCode" value={brandCode ?? ''} />
            <input type="hidden" name="jumiaBrandName" value={brandName} />
            <input type="hidden" name="jumiaCategoryCode" value={categoryCode ?? ''} />
            <input type="hidden" name="jumiaCategoryName" value={categoryName} />

            <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                    <h3 className="text-sm font-black text-gray-900">
                        Catalogue Jumia (Marque & Catégorie PIM)
                    </h3>
                    <p className="text-xs text-gray-500">
                        Sélectionnez les codes officiels Jumia via <code className="text-[11px]">/catalog/brands</code> et <code className="text-[11px]">/catalog/categories</code>.
                    </p>
                </div>
                <button
                    type="button"
                    onClick={() => {
                        fetchBrands(brandPage)
                        fetchCategories(catPage, catSize, attributeSetName)
                    }}
                    disabled={loadingBrands || loadingCats}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-orange-200 bg-white px-3 py-1.5 text-xs font-bold text-orange-700 hover:bg-orange-100 disabled:opacity-50 transition-colors"
                >
                    <RefreshCw className={`w-3.5 h-3.5 ${(loadingBrands || loadingCats) ? 'animate-spin' : ''}`} />
                    Actualiser Jumia
                </button>
            </div>

            {apiWarning && (
                <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-amber-600" />
                    <span>{apiWarning}</span>
                </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {/* Select Marque Jumia */}
                <div className="rounded-xl border border-gray-200 bg-white p-3.5 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                        <label htmlFor="jumiaBrandSelect" className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-gray-700">
                            <Tag className="w-3.5 h-3.5 text-orange-600" />
                            Marque Jumia
                        </label>
                        <div className="flex items-center gap-1 text-[11px] text-gray-500">
                            <button
                                type="button"
                                onClick={() => fetchBrands(Math.max(1, brandPage - 1))}
                                disabled={loadingBrands || brandPage <= 1}
                                aria-label="Page précédente marques"
                                className="rounded border border-gray-200 p-1 hover:bg-gray-100 disabled:opacity-35"
                            >
                                <ChevronLeft className="w-3.5 h-3.5" />
                            </button>
                            <input
                                type="number"
                                min={1}
                                max={Math.max(1, brandTotalPages)}
                                value={brandPage}
                                onChange={(e) => {
                                    const p = Number(e.target.value)
                                    if (p >= 1) setBrandPage(p)
                                }}
                                onBlur={() => fetchBrands(brandPage)}
                                onKeyDown={(e) => {
                                    if (e.key === 'Enter') {
                                        e.preventDefault()
                                        fetchBrands(brandPage)
                                    }
                                }}
                                aria-label="Numéro de page marques Jumia"
                                className="w-14 rounded border border-gray-200 px-1.5 py-0.5 text-center text-xs font-semibold"
                            />
                            <span>/ {brandTotalPages}</span>
                            <button
                                type="button"
                                onClick={() => fetchBrands(Math.min(brandTotalPages, brandPage + 1))}
                                disabled={loadingBrands || brandPage >= brandTotalPages}
                                aria-label="Page suivante marques"
                                className="rounded border border-gray-200 p-1 hover:bg-gray-100 disabled:opacity-35"
                            >
                                <ChevronRight className="w-3.5 h-3.5" />
                            </button>
                        </div>
                    </div>

                    <input
                        type="text"
                        value={brandFilter}
                        onChange={(e) => setBrandFilter(e.target.value)}
                        placeholder="Filtrer cette page (nom ou code)..."
                        className="w-full rounded-lg border border-gray-200 px-3 py-1.5 text-xs focus:border-orange-400 focus:outline-none"
                    />

                    <select
                        id="jumiaBrandSelect"
                        aria-label="Marque Jumia"
                        value={selectedBrandValue}
                        onChange={(e) => handleBrandSelect(e.target.value)}
                        className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm font-medium text-gray-900 focus:border-transparent focus:ring-2 focus:ring-orange-500"
                    >
                        <option value="">
                            {allowDefaultOption
                                ? '— Défaut boutique / Generic —'
                                : '— Sélectionner une marque Jumia —'}
                        </option>
                        {brandOptions.map((b) => (
                            <option key={b.code} value={`${b.code}::${b.name}`}>
                                {b.name} ({b.code})
                            </option>
                        ))}
                    </select>
                </div>

                {/* Select Catégorie Jumia */}
                <div className="rounded-xl border border-gray-200 bg-white p-3.5 space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                        <label htmlFor="jumiaCategorySelect" className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-gray-700">
                            <FolderTree className="w-3.5 h-3.5 text-orange-600" />
                            Catégorie Jumia
                        </label>
                        <div className="flex items-center gap-1 text-[11px] text-gray-500">
                            <select
                                aria-label="Taille de page catégories"
                                value={catSize}
                                onChange={(e) => {
                                    const nextSize = Number(e.target.value)
                                    setCatSize(nextSize)
                                    fetchCategories(1, nextSize, attributeSetName)
                                }}
                                className="rounded border border-gray-200 px-1.5 py-0.5 text-[11px] font-semibold bg-white"
                            >
                                <option value={50}>50</option>
                                <option value={100}>100</option>
                                <option value={200}>200</option>
                            </select>
                            <button
                                type="button"
                                onClick={() => fetchCategories(Math.max(1, catPage - 1), catSize, attributeSetName)}
                                disabled={loadingCats || catPage <= 1}
                                aria-label="Page précédente catégories"
                                className="rounded border border-gray-200 p-1 hover:bg-gray-100 disabled:opacity-35"
                            >
                                <ChevronLeft className="w-3.5 h-3.5" />
                            </button>
                            <span>p.{catPage}/{catTotalPages}</span>
                            <button
                                type="button"
                                onClick={() => fetchCategories(Math.min(catTotalPages, catPage + 1), catSize, attributeSetName)}
                                disabled={loadingCats || catPage >= catTotalPages}
                                aria-label="Page suivante catégories"
                                className="rounded border border-gray-200 p-1 hover:bg-gray-100 disabled:opacity-35"
                            >
                                <ChevronRight className="w-3.5 h-3.5" />
                            </button>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        <input
                            type="text"
                            value={catFilter}
                            onChange={(e) => setCatFilter(e.target.value)}
                            placeholder="Filtrer liste (nom ou code)..."
                            className="w-full rounded-lg border border-gray-200 px-3 py-1.5 text-xs focus:border-orange-400 focus:outline-none"
                        />
                        <div className="flex gap-1">
                            <input
                                type="text"
                                value={attributeSetName}
                                onChange={(e) => setAttributeSetName(e.target.value)}
                                onKeyDown={(e) => {
                                    if (e.key === 'Enter') {
                                        e.preventDefault()
                                        fetchCategories(1, catSize, attributeSetName)
                                    }
                                }}
                                placeholder="attributeSetName..."
                                className="flex-1 min-w-0 rounded-lg border border-gray-200 px-2.5 py-1.5 text-xs focus:border-orange-400 focus:outline-none"
                            />
                            <button
                                type="button"
                                onClick={() => fetchCategories(1, catSize, attributeSetName)}
                                className="rounded-lg bg-orange-100 px-2.5 py-1 text-[11px] font-bold text-orange-800 hover:bg-orange-200"
                            >
                                OK
                            </button>
                        </div>
                    </div>

                    <select
                        id="jumiaCategorySelect"
                        aria-label="Catégorie Jumia"
                        value={selectedCategoryValue}
                        onChange={(e) => handleCategorySelect(e.target.value)}
                        className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm font-medium text-gray-900 focus:border-transparent focus:ring-2 focus:ring-orange-500"
                    >
                        <option value="">
                            {allowDefaultOption
                                ? '— Défaut boutique —'
                                : '— Sélectionner une catégorie Jumia —'}
                        </option>
                        {categoryOptions.map((c) => (
                            <option key={c.code} value={`${c.code}::${c.name}`}>
                                {c.name} ({c.code}){c.attributeSetName ? ` [${c.attributeSetName}]` : ''}
                            </option>
                        ))}
                    </select>
                </div>
            </div>
        </div>
    )
}
