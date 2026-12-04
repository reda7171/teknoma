'use client'

import { useState, useEffect } from 'react'
import { Percent, Tag } from 'lucide-react'

interface ProductPromoPricingProps {
    initialPrice?: number
    initialOriginalPrice?: number | null
}

// Calcule le pourcentage de remise arrondi entre l'ancien prix et le prix de vente
function computePercent(orig: number, sale: number): string {
    if (!Number.isFinite(orig) || !Number.isFinite(sale) || orig <= 0 || sale >= orig) return ''
    const pct = Math.round(((orig - sale) / orig) * 100)
    return pct > 0 ? String(pct) : ''
}

export default function ProductPromoPricing({
    initialPrice,
    initialOriginalPrice,
}: ProductPromoPricingProps) {
    const [priceStr, setPriceStr] = useState<string>(() =>
        initialPrice !== undefined && !Number.isNaN(initialPrice) ? String(initialPrice) : ''
    )
    const [originalPriceStr, setOriginalPriceStr] = useState<string>(() =>
        initialOriginalPrice && initialPrice !== undefined && initialOriginalPrice > initialPrice
            ? String(initialOriginalPrice)
            : ''
    )
    const [promoPercentStr, setPromoPercentStr] = useState<string>(() =>
        initialOriginalPrice && initialPrice !== undefined && initialOriginalPrice > initialPrice
            ? computePercent(initialOriginalPrice, initialPrice)
            : ''
    )

    useEffect(() => {
        if (initialPrice !== undefined && !Number.isNaN(initialPrice)) {
            setPriceStr(String(initialPrice))
            if (initialOriginalPrice && initialOriginalPrice > initialPrice) {
                setOriginalPriceStr(String(initialOriginalPrice))
                setPromoPercentStr(computePercent(initialOriginalPrice, initialPrice))
            } else {
                setOriginalPriceStr('')
                setPromoPercentStr('')
            }
        }
    }, [initialPrice, initialOriginalPrice])

    const handlePriceChange = (val: string) => {
        setPriceStr(val)
        const sale = parseFloat(val)
        const orig = parseFloat(originalPriceStr)
        if (!Number.isNaN(sale) && !Number.isNaN(orig) && orig > sale) {
            setPromoPercentStr(computePercent(orig, sale))
        } else {
            setPromoPercentStr('')
        }
    }

    const handleOriginalPriceChange = (val: string) => {
        setOriginalPriceStr(val)
        const orig = parseFloat(val)
        const sale = parseFloat(priceStr)
        if (!Number.isNaN(orig) && !Number.isNaN(sale) && orig > sale) {
            setPromoPercentStr(computePercent(orig, sale))
        } else {
            setPromoPercentStr('')
        }
    }

    const handlePromoPercentChange = (val: string) => {
        setPromoPercentStr(val)
        const pct = parseFloat(val)

        if (!val.trim() || Number.isNaN(pct) || pct <= 0) {
            const orig = parseFloat(originalPriceStr)
            if (!Number.isNaN(orig) && orig > 0) {
                setPriceStr(String(orig))
            }
            setOriginalPriceStr('')
            return
        }

        const clampedPct = Math.min(99, Math.max(1, pct))
        const currentOrig = parseFloat(originalPriceStr)
        const currentSale = parseFloat(priceStr)
        const basePrice = !Number.isNaN(currentOrig) && currentOrig > 0
            ? currentOrig
            : (!Number.isNaN(currentSale) && currentSale > 0 ? currentSale : 0)

        if (basePrice > 0) {
            setOriginalPriceStr(String(basePrice))
            const discounted = Math.round(basePrice * (1 - clampedPct / 100) * 100) / 100
            setPriceStr(String(discounted))
        }
    }

    const saleNum = parseFloat(priceStr)
    const origNum = parseFloat(originalPriceStr)
    const hasPromo = !Number.isNaN(saleNum) && !Number.isNaN(origNum) && origNum > saleNum
    const activePct = hasPromo ? Math.round(((origNum - saleNum) / origNum) * 100) : 0

    return (
        <div className="md:col-span-2 rounded-xl border border-gray-200 bg-gray-50/70 p-4 space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                {/* Prix de vente final */}
                <div>
                    <label htmlFor="price" className="block text-sm font-medium text-gray-700 mb-2">
                        Prix de Vente (MAD) <span className="text-red-500">*</span>
                    </label>
                    <input
                        type="number"
                        id="price"
                        name="price"
                        required
                        min="0"
                        step="0.01"
                        value={priceStr}
                        onChange={(e) => handlePriceChange(e.target.value)}
                        className="w-full px-4 py-2 bg-white border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#1976D2] focus:border-transparent font-semibold text-gray-900"
                        placeholder="150"
                    />
                </div>

                {/* Pourcentage de promotion */}
                <div>
                    <label htmlFor="promoPercent" className="block text-sm font-medium text-gray-700 mb-2">
                        Promotion (%)
                    </label>
                    <div className="relative">
                        <input
                            type="number"
                            id="promoPercent"
                            name="promoPercent"
                            min="0"
                            max="99"
                            step="1"
                            value={promoPercentStr}
                            onChange={(e) => handlePromoPercentChange(e.target.value)}
                            className="w-full pl-4 pr-9 py-2 bg-white border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#1976D2] focus:border-transparent font-semibold text-[#1976D2]"
                            placeholder="Ex: 20"
                        />
                        <Percent className="w-4 h-4 text-gray-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    </div>
                </div>

                {/* Ancien prix (Prix barré) */}
                <div>
                    <label htmlFor="originalPrice" className="block text-sm font-medium text-gray-700 mb-2">
                        Prix barré / Ancien prix (MAD)
                    </label>
                    <input
                        type="number"
                        id="originalPrice"
                        name="originalPrice"
                        min="0"
                        step="0.01"
                        value={originalPriceStr}
                        onChange={(e) => handleOriginalPriceChange(e.target.value)}
                        className="w-full px-4 py-2 bg-white border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#1976D2] focus:border-transparent text-gray-600"
                        placeholder="Laisser vide si aucune promo"
                    />
                </div>
            </div>

            {hasPromo && (
                <div className="flex flex-wrap items-center gap-2 rounded-lg border border-emerald-200 bg-white px-3 py-2 text-xs">
                    <Tag className="w-3.5 h-3.5 text-[#4e8200]" />
                    <span className="font-semibold text-gray-600">Aperçu client :</span>
                    <span className="font-black text-[#1A1C1F]">{saleNum.toFixed(2)} MAD</span>
                    <span className="text-gray-400 line-through">{origNum.toFixed(2)} MAD</span>
                    <span className="rounded-full bg-[#75C300] px-2 py-0.5 text-[11px] font-black text-[#1A1C1F]">
                        -{activePct}%
                    </span>
                </div>
            )}
        </div>
    )
}
