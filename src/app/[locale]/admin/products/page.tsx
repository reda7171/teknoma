import { prisma } from '@/lib/prisma'
import Link from 'next/link'
import { Plus, Upload, AlertTriangle } from 'lucide-react'
import BooksTable from './BooksTable'
import { normalizeImage } from '@/lib/utils'
import CatalogButton from '@/components/admin/CatalogButton'
import CatalogImageButton from '@/components/admin/CatalogImageButton'
import EmptyLibraryButton from '@/components/admin/EmptyLibraryButton'
import SyncJumiaStockButton from '@/components/admin/SyncJumiaStockButton'
import CheckJumiaAvailabilityButton from '@/components/admin/CheckJumiaAvailabilityButton'

import { Prisma } from '@prisma/client'

import { RETIRED_ACCESSORY_CATEGORIES } from '@/lib/pets-catalog'
import BookFilters from './BookFilters'
import { getCategoryTree } from '@/lib/actions/category-tree'
import { getAdminRole, getAdminUser } from '@/lib/actions/auth'
import { calculateBookSeoScore } from '@/lib/utils/seo-score'
import { DashboardPrivacyProvider } from '@/components/admin/DashboardPrivacyContext'
import DashboardPrivacyToggle from '@/components/admin/DashboardPrivacyToggle'
import SensitiveValue from '@/components/admin/SensitiveValue'

export default async function BooksPage({ searchParams }: { searchParams: Promise<{ page?: string, search?: string, status?: string, type?: string, lang?: string, sort?: string, limit?: string, jumia?: string, condition?: string, category?: string, subCategory?: string, seoScore?: string, linked?: string }> }) {
    const params = await searchParams
    const currentPage = Number(params.page) || 1
    const ITEMS_PER_PAGE = Number(params.limit) || 20
    const searchQuery = params.search || ''
    const statusParam = params.status || ''
    const typeParam = params.type || ''
    const langParam = params.lang || ''
    const sortParam = params.sort || ''
    const jumiaParam = params.jumia || ''
    const conditionParam = params.condition || ''
    const categoryParam = params.category || ''
    const subCategoryParam = params.subCategory || ''
    const seoScoreParam = params.seoScore || ''
    const linkedParam = params.linked || ''

    const categoryTreePromise = getCategoryTree()
    const [role, userId, warehouses, anomalyCount] = await Promise.all([
        getAdminRole(),
        getAdminUser(),
        prisma.warehouse.findMany({
            where: { active: true },
            select: { id: true, name: true },
            orderBy: { name: 'asc' },
        }),
        prisma.book.count({
            where: {
                sellerSku: { not: null, notIn: [''] },
                isSyncedWithJumia: false
            }
        })
    ])

    const mapWarehouseStocks = (inventories: { warehouseId: string, quantity: number }[] = []) =>
        warehouses.map(warehouse => ({
            warehouseId: warehouse.id,
            warehouseName: warehouse.name,
            quantity: inventories.find(inventory => inventory.warehouseId === warehouse.id)?.quantity ?? 0,
        }))

    const where: Prisma.BookWhereInput = {
        ...(role === 'SELLER' && userId ? { sellerId: userId } : {}),
        ...(searchQuery && {
            OR: [
                { title: { contains: searchQuery } },
                { titleFr: { contains: searchQuery } },
                { titleEn: { contains: searchQuery } },
                { author: { contains: searchQuery } },
                { category: { contains: searchQuery } },
                { sellerSku: { contains: searchQuery } }
            ]
        }),
        ...(statusParam.split(',').includes('no-image') && {
            image: { in: ['', '/book-placeholder.png'] }
        }),
        ...(statusParam.split(',').includes('out-of-stock') && {
            stock: { lte: 0 }
        }),
        ...(statusParam.split(',').includes('in-stock') && {
            stock: { gt: 0 }
        }),
        ...(statusParam.split(',').includes('active') && {
            active: true
        }),
        ...(statusParam.split(',').includes('inactive') && {
            active: false
        }),
        ...(statusParam.split(',').includes('promo') && {
            originalPrice: { not: null, gt: prisma.book.fields.price }
        }),
        ...(langParam && {
            language: { in: langParam.split(',') }
        }),
        ...(jumiaParam.split(',').includes('synced') && {
            isSyncedWithJumia: true
        }),
        ...(jumiaParam.split(',').includes('not-synced') && {
            isSyncedWithJumia: false
        }),
        ...(jumiaParam.split(',').includes('has-sku') && {
            sellerSku: { not: null, notIn: [''] }
        }),
        ...(jumiaParam.split(',').includes('no-sku') && {
            OR: [
                { sellerSku: null },
                { sellerSku: '' }
            ]
        }),
        ...(jumiaParam.split(',').includes('anomaly') && {
            sellerSku: { not: null, notIn: [''] },
            isSyncedWithJumia: false
        }),
        ...(categoryParam && {
            category: { in: categoryParam.split(',') }
        }),
        ...(subCategoryParam && {
            subCategory: { in: subCategoryParam.split(',') }
        }),
        ...(linkedParam === 'linked' && {
            isSyncedWithJumia: true
        }),
        ...(linkedParam === 'unlinked' && {
            isSyncedWithJumia: false
        }),
        ...(linkedParam === 'anomaly' && {
            sellerSku: { not: null, notIn: [''] },
            isSyncedWithJumia: false
        })
    }

    const productTypes = typeParam ? typeParam.split(',') : ['all']

    let allProducts: any[] = []

    // 1. Fetch Books
    if (productTypes.includes('all') || productTypes.includes('book') || productTypes.includes('food') || productTypes.includes('care')) {
        const books = await prisma.book.findMany({
            where,
            select: {
                id: true,
                title: true,
                titleFr: true,
                titleEn: true,
                author: true,
                price: true,
                originalPrice: true,
                costPrice: true,
                stock: true,
                image: true,
                category: true,
                subCategory: true,
                language: true,
                description: true,
                descriptionFr: true,
                seoKeywords: true,
                isbn: true,
                longDescription: true,
                active: true,
                isOriginal: true,
                sellerSku: true,
                isSyncedWithJumia: true,
                jumiaStock: true,
                condition: true,
                displayOrder: true,
                createdAt: true,
                inventories: { select: { warehouseId: true, quantity: true } },
                _count: { select: { orderItems: { where: { order: { status: 'CONFIRMED' } } }, posts: true } }
            }
        })
        allProducts.push(...books.map(b => ({
            ...b,
            warehouseStocks: mapWarehouseStocks(b.inventories),
            productType: 'BOOK',
            orderCount: b._count?.orderItems || 0,
            sellerSku: b.sellerSku,
            isSyncedWithJumia: b.isSyncedWithJumia,
            jumiaStock: b.jumiaStock,
            hasArticle: (b._count?.posts || 0) > 0,
            seoScore: calculateBookSeoScore(b)
        })))
    }

    // 2. Fetch Packs
    if (productTypes.includes('all') || productTypes.includes('pack')) {
        const packWhere: any = {}
        if (searchQuery) {
            packWhere.OR = [ { name: { contains: searchQuery } }, { nameFr: { contains: searchQuery } }, { nameEn: { contains: searchQuery } }, { description: { contains: searchQuery } }, { sellerSku: { contains: searchQuery } } ]
        }
        if (statusParam.split(',').includes('active')) packWhere.active = true
        if (statusParam.split(',').includes('inactive')) packWhere.active = false
        if (jumiaParam.split(',').includes('synced')) packWhere.isSyncedWithJumia = true
        if (jumiaParam.split(',').includes('not-synced')) packWhere.isSyncedWithJumia = false
        if (jumiaParam.split(',').includes('has-sku')) packWhere.sellerSku = { not: null }
        if (jumiaParam.split(',').includes('no-sku')) packWhere.sellerSku = null
        if (jumiaParam.split(',').includes('anomaly') || linkedParam === 'anomaly') {
            packWhere.sellerSku = { not: null, notIn: [''] }
            packWhere.isSyncedWithJumia = false
        }
        if (linkedParam === 'linked') packWhere.isSyncedWithJumia = true
        if (linkedParam === 'unlinked') packWhere.isSyncedWithJumia = false

        if (statusParam.split(',').includes('no-image')) {
            packWhere.image = { in: ['', '/book-placeholder.png'] }
        }
        if (langParam) {
            packWhere.language = { in: langParam.split(',') }
        }

        const packs = await prisma.pack.findMany({
            where: packWhere,
            include: {
                books: {
                    include: {
                        book: {
                            select: {
                                stock: true,
                                inventories: { select: { warehouseId: true, quantity: true } }
                            }
                        }
                    }
                },
                _count: { select: { orderItems: { where: { order: { status: 'CONFIRMED' } } } } }
            }
        })

        const mappedPacks = packs.map(p => {
            const componentStocks = p.books.map(pb => pb.book.stock)
            const packStock = componentStocks.length > 0 ? Math.min(...componentStocks) : 0
            const warehouseStocks = warehouses.map(warehouse => {
                const quantities = p.books.map(pb =>
                    pb.book.inventories.find(inventory => inventory.warehouseId === warehouse.id)?.quantity ?? 0
                )
                return {
                    warehouseId: warehouse.id,
                    warehouseName: warehouse.name,
                    quantity: quantities.length > 0 ? Math.min(...quantities) : 0,
                }
            })
            return {
                id: p.id,
                title: p.name,
                titleFr: p.nameFr,
                titleEn: p.nameEn,
                author: 'Pack',
                price: p.price,
                originalPrice: p.originalPrice || null,
                costPrice: p.costPrice || 0,
                stock: packStock,
                warehouseStocks,
                image: p.image || '/book-placeholder.png',
                category: 'PACK',
                language: p.language || 'fr',
                description: p.description || '',
                active: p.active,
                isOriginal: true,
                productType: 'PACK',
                orderCount: p._count?.orderItems || 0,
                sellerSku: p.sellerSku,
                isSyncedWithJumia: p.isSyncedWithJumia,
                jumiaStock: p.jumiaStock,
                createdAt: p.createdAt
            }
        }).filter(p => {
            if (statusParam.split(',').includes('out-of-stock') && p.stock > 0) return false;
            if (statusParam.split(',').includes('in-stock') && p.stock <= 0) return false;
            if (statusParam.split(',').includes('promo') && !(p.originalPrice && p.originalPrice > p.price)) return false;
            return true;
        })

        allProducts.push(...mappedPacks)
    }

    // 3. Fetch Accessories (Kids, USB, Bookmarks, etc)
    const accessoryTypes = productTypes.filter(t => ['accessory', 'kids', 'usb', 'bookmarks'].includes(t))
    if (productTypes.includes('all') || accessoryTypes.length > 0) {
        const extraWhere: any = {}
        if (searchQuery) {
            extraWhere.OR = [ { name: { contains: searchQuery } }, { description: { contains: searchQuery } }, { sellerSku: { contains: searchQuery } } ]
        }
        if (statusParam.split(',').includes('active')) extraWhere.active = true
        if (statusParam.split(',').includes('inactive')) extraWhere.active = false
        if (statusParam.split(',').includes('out-of-stock')) extraWhere.stock = { lte: 0 }
        if (statusParam.split(',').includes('in-stock')) extraWhere.stock = { gt: 0 }
        if (statusParam.split(',').includes('no-image')) extraWhere.image = { in: ['', '/book-placeholder.png'] }
        if (jumiaParam.split(',').includes('synced')) extraWhere.isSyncedWithJumia = true
        if (jumiaParam.split(',').includes('not-synced')) extraWhere.isSyncedWithJumia = false
        if (jumiaParam.split(',').includes('has-sku')) extraWhere.sellerSku = { not: null, notIn: [''] }
        if (jumiaParam.split(',').includes('no-sku')) extraWhere.OR = [{ sellerSku: null }, { sellerSku: '' }]
        if (jumiaParam.split(',').includes('anomaly') || linkedParam === 'anomaly') {
            extraWhere.sellerSku = { not: null, notIn: [''] }
            extraWhere.isSyncedWithJumia = false
        }
        if (linkedParam === 'linked') extraWhere.isSyncedWithJumia = true
        if (linkedParam === 'unlinked') extraWhere.isSyncedWithJumia = false

        if (!productTypes.includes('all') && accessoryTypes.length > 0) {
            extraWhere.category = accessoryTypes.includes('accessory') ? { notIn: RETIRED_ACCESSORY_CATEGORIES } : { in: accessoryTypes.map(t => t.toUpperCase()) }
        }

        const extras = await prisma.extraProduct.findMany({
            where: extraWhere,
            include: {
                inventories: { select: { warehouseId: true, quantity: true } },
                _count: { select: { orderItems: { where: { order: { status: 'CONFIRMED' } } } } }
            }
        })
        allProducts.push(...extras.map(e => ({
            id: e.id,
            title: e.name,
            titleFr: null,
            titleEn: null,
            author: 'Accessoire High-Tech',
            price: e.price,
            originalPrice: (e as any).originalPrice || null,
            costPrice: e.costPrice || 0,
            stock: e.stock,
            warehouseStocks: mapWarehouseStocks(e.inventories),
            image: e.image || '/book-placeholder.png',
            category: e.category,
            language: 'fr',
            description: e.description || '',
            active: e.active,
            isOriginal: true,
            productType: 'EXTRA',
            orderCount: e._count?.orderItems || 0,
            sellerSku: e.sellerSku,
            isSyncedWithJumia: e.isSyncedWithJumia,
            jumiaStock: e.jumiaStock,
            createdAt: e.createdAt
        })).filter(e => {
            if (statusParam.split(',').includes('promo') && !(e.originalPrice && e.originalPrice > e.price)) return false;
            return true;
        }))
    }

    // NEW = produit neuf. GOOD et USED sont regroupés comme produits d’occasion.
    // Les packs et accessoires sont considérés comme neufs et sont donc exclus
    // du filtre « Produits d’occasion ».
    if (conditionParam === 'new') {
        allProducts = allProducts.filter(product => product.productType !== 'BOOK' || product.condition === 'NEW')
    } else if (conditionParam === 'old') {
        allProducts = allProducts.filter(product => product.productType === 'BOOK' && ['GOOD', 'USED'].includes(product.condition))
    }

    // Filtre Score SEO (ex: <= 80)
    if (seoScoreParam === 'lte80' || seoScoreParam === '<=80') {
        allProducts = allProducts.filter(product => product.productType === 'BOOK' && (product.seoScore ?? 0) <= 80)
    } else if (seoScoreParam === 'gt80' || seoScoreParam === '>80') {
        allProducts = allProducts.filter(product => product.productType === 'BOOK' && (product.seoScore ?? 0) > 80)
    }

    const totalBooks = allProducts.length
    const activeBooks = allProducts.filter(b => b.active).length
    const stockProducts = productTypes.includes('all') ? allProducts.filter(p => p.productType === 'BOOK') : allProducts
    const totalStock = stockProducts.reduce((sum, p) => sum + (p.stock || 0), 0)
    const stockValue = stockProducts.reduce((sum, p) => sum + ((p.costPrice || 0) * (p.stock || 0)), 0)

    // Manual sorting
    if (sortParam === 'created-asc') allProducts.sort((a, b) => new Date(a.createdAt || 0).getTime() - new Date(b.createdAt || 0).getTime())
    else if (sortParam === 'created-desc') allProducts.sort((a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime())
    else if (sortParam === 'price-asc') allProducts.sort((a, b) => a.price - b.price)
    else if (sortParam === 'price-desc') allProducts.sort((a, b) => b.price - a.price)
    else if (sortParam === 'promo-desc' || sortParam === 'promo-asc') {
        const promoPct = (p: any) => (p.originalPrice && p.originalPrice > p.price) ? ((p.originalPrice - p.price) / p.originalPrice) * 100 : 0
        allProducts.sort((a, b) => sortParam === 'promo-desc' ? promoPct(b) - promoPct(a) : promoPct(a) - promoPct(b))
    }
    else if (sortParam === 'stock-asc') allProducts.sort((a, b) => a.stock - b.stock)
    else if (sortParam === 'stock-desc') allProducts.sort((a, b) => b.stock - a.stock)
    else if (sortParam === 'title-asc' || sortParam === 'a-z') {
        allProducts.sort((a, b) => {
            const titleA = ((a.language === 'fr' ? (a.titleFr || a.title) : a.language === 'en' ? (a.titleEn || a.title) : a.title) || '').trim()
            const titleB = ((b.language === 'fr' ? (b.titleFr || b.title) : b.language === 'en' ? (b.titleEn || b.title) : b.title) || '').trim()
            return titleA.localeCompare(titleB, undefined, { sensitivity: 'base', numeric: true })
        })
    }
    else if (sortParam === 'title-desc' || sortParam === 'z-a') {
        allProducts.sort((a, b) => {
            const titleA = ((a.language === 'fr' ? (a.titleFr || a.title) : a.language === 'en' ? (a.titleEn || a.title) : a.title) || '').trim()
            const titleB = ((b.language === 'fr' ? (b.titleFr || b.title) : b.language === 'en' ? (b.titleEn || b.title) : b.title) || '').trim()
            return titleB.localeCompare(titleA, undefined, { sensitivity: 'base', numeric: true })
        })
    }
    else if (sortParam === 'orders-asc') allProducts.sort((a, b) => a.orderCount - b.orderCount)
    else if (sortParam === 'orders-desc') allProducts.sort((a, b) => b.orderCount - a.orderCount)
    else if (sortParam === 'seo-asc') allProducts.sort((a, b) => (a.seoScore || 0) - (b.seoScore || 0))
    else if (sortParam === 'seo-desc') allProducts.sort((a, b) => (b.seoScore || 0) - (a.seoScore || 0))
    else {
        // Default sort by displayOrder (if book) and createdAt
        allProducts.sort((a, b) => {
            if (a.displayOrder !== undefined && b.displayOrder !== undefined && a.displayOrder !== b.displayOrder) {
                return a.displayOrder - b.displayOrder;
            }
            return new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime()
        })
    }

    const normalizedBooks = allProducts.slice((currentPage - 1) * ITEMS_PER_PAGE, currentPage * ITEMS_PER_PAGE).map(b => ({ ...b, image: normalizeImage(b.image) }))
    const totalPages = Math.ceil(totalBooks / ITEMS_PER_PAGE)

    const activeFilters = {
        search: searchQuery,
        status: statusParam,
        type: typeParam,
        lang: langParam,
        sort: sortParam,
        jumia: jumiaParam,
        condition: conditionParam,
        category: categoryParam,
        subCategory: subCategoryParam,
        seoScore: seoScoreParam,
        linked: linkedParam,
        limit: params.limit || ''
    }

    const categoryTree = await categoryTreePromise
    const mainCategories = Object.keys(categoryTree)

    return (
        <DashboardPrivacyProvider>
            <div className="space-y-8">
                {/* Header */}
                <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6 pb-6 border-b border-gray-100">
                    <div>
                        <h1 className="text-3xl font-black text-gray-900 tracking-tight">Gestion du Catalogue</h1>
                        <p className="mt-1 text-sm text-gray-500 font-medium">
                            Gérez vos produits, stocks et publications sociales.
                        </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-3">
                        <DashboardPrivacyToggle />
                        <Link
                            href="/admin/products/pending"
                            className="inline-flex items-center px-5 py-2.5 bg-amber-50 text-amber-700 font-bold text-sm rounded-xl hover:bg-amber-100 transition-colors"
                        >
                            En attente
                        </Link>
                        <Link
                            href={linkedParam === 'anomaly' ? '/admin/products' : '/admin/products?linked=anomaly'}
                            className={`inline-flex items-center px-4 py-2.5 font-bold text-xs rounded-xl border transition-all ${
                                linkedParam === 'anomaly' || jumiaParam.split(',').includes('anomaly')
                                    ? 'bg-red-600 text-white border-red-700 shadow-md ring-2 ring-red-200'
                                    : 'bg-red-50 text-red-700 border-red-200 hover:bg-red-100'
                            }`}
                            title="Afficher uniquement les produits avec SKU renseigné mais non trouvés sur Jumia"
                        >
                            <AlertTriangle className="w-3.5 h-3.5 mr-1.5" />
                            SKU en anomalie {anomalyCount > 0 && `(${anomalyCount})`}
                        </Link>
                        <div className="flex gap-2">
                            <CheckJumiaAvailabilityButton />
                            <SyncJumiaStockButton />
                            <CatalogButton />
                            <CatalogImageButton />
                        </div>
                        <Link
                            href="/admin/products/bulk-import"
                            className="inline-flex items-center px-5 py-2.5 bg-emerald-50 text-emerald-700 font-bold text-sm rounded-xl hover:bg-emerald-100 transition-colors"
                        >
                            <Upload className="w-4 h-4 mr-2" />
                            Importer
                        </Link>
                        <Link
                            href="/admin/products/new"
                            className="inline-flex items-center px-5 py-2.5 bg-black text-white font-bold text-sm rounded-xl hover:bg-gray-900 transition-all shadow-xl shadow-black/10 active:scale-95"
                        >
                            <Plus className="w-4 h-4 mr-2" />
                            Ajouter
                        </Link>
                    </div>
                </div>

                {/* Stats Cards */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                    {[
                        { label: 'Total Produits', value: totalBooks, color: 'text-gray-900', isSensitive: false },
                        { label: 'Produits Actifs', value: activeBooks, color: 'text-green-600', isSensitive: false },
                        { label: 'Stock Total', value: totalStock, color: 'text-blue-600', isSensitive: false },
                        { label: 'Valeur Stock', value: `${stockValue.toFixed(0)} درهم`, color: 'text-purple-600', isSensitive: true }
                    ].map((stat, i) => (
                        <div key={i} className="bg-white rounded-3xl border border-gray-200 p-6 shadow-sm hover:shadow-md transition-shadow">
                            <div className="flex items-center justify-between">
                                <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest">{stat.label}</p>
                            </div>
                            <div className={`mt-2 text-2xl font-black ${stat.color}`}>
                                {stat.isSensitive ? (
                                    <SensitiveValue name={stat.label} value={stat.value} showInlineEye={true} />
                                ) : (
                                    stat.value
                                )}
                            </div>
                        </div>
                    ))}
                </div>

            <div className="flex flex-col gap-8">
                {/* Search & Filters */}
                <BookFilters
                    activeFilters={activeFilters}
                    totalCount={totalBooks}
                    categories={mainCategories}
                    categoryTree={categoryTree}
                />

                {/* Table Content */}
                <div className="w-full">
                    <div className="bg-white rounded-3xl border border-gray-200 overflow-hidden shadow-sm">
                        <BooksTable
                            books={normalizedBooks}
                            pageNumber={currentPage}
                            totalProviderPages={totalPages}
                            activeFilters={activeFilters}
                            limit={ITEMS_PER_PAGE}
                            warehouses={warehouses}
                        />
                    </div>
                </div>
            </div>
            </div>
        </DashboardPrivacyProvider>
    )
}
