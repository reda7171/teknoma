import { NextRequest, NextResponse } from 'next/server'
import { verifyAdmin } from '@/lib/actions/auth'
import { JumiaAPI } from '@/lib/jumia-api'
import { rateLimit, getIpIdentifier } from '@/lib/rate-limit'

export const dynamic = 'force-dynamic'

export async function GET(req: NextRequest) {
    try {
        await verifyAdmin()
    } catch {
        return NextResponse.json({ success: false, error: 'Non autorisé' }, { status: 401 })
    }

    try {
        const ip = await getIpIdentifier()
        const limiter = await rateLimit(`jumia_catalog_${ip}`, { limit: 60, windowMs: 60000 })
        if (!limiter.success) {
            return NextResponse.json({ success: false, error: 'Trop de requêtes, veuillez patienter.' }, { status: 429 })
        }

        const { searchParams } = new URL(req.url)
        const type = searchParams.get('type') === 'categories' ? 'categories' : 'brands'
        const page = Math.max(1, Number.parseInt(searchParams.get('page') || '1', 10) || 1)
        const rawSize = Number.parseInt(searchParams.get('size') || '100', 10)
        const size = Number.isFinite(rawSize) && rawSize > 0 ? Math.min(200, rawSize) : 100
        const attributeSetName = searchParams.get('attributeSetName')?.trim().slice(0, 120) || undefined

        const jumia = await JumiaAPI.getInstance()
        if (!jumia) {
            return NextResponse.json({
                success: false,
                connected: false,
                error: "Connexion Jumia indisponible. Vérifiez vos identifiants dans Configuration > Jumia."
            })
        }

        if (type === 'brands') {
            const data = await jumia.getBrands(page)
            const brands = Array.isArray(data?.brands) ? data.brands : Array.isArray(data?.data) ? data.data : []
            return NextResponse.json({
                success: true,
                connected: true,
                brands: brands.map((b: any) => ({
                    code: Number(b.code),
                    name: String(b.name || '')
                })).filter((b: any) => !Number.isNaN(b.code) && b.name),
                page: data?.page || { current: page, totalOfPages: 1 }
            })
        }

        const data = await jumia.getCategories(page, attributeSetName, size)
        const categories = Array.isArray(data?.categories) ? data.categories : Array.isArray(data?.data) ? data.data : []
        return NextResponse.json({
            success: true,
            connected: true,
            categories: categories.map((c: any) => ({
                code: Number(c.code),
                name: String(c.name || c.label || ''),
                attributeSetName: c.attributeSet?.name || c.attributeSetName || undefined
            })).filter((c: any) => !Number.isNaN(c.code) && c.name),
            page: data?.page || { current: page, totalOfPages: 1 }
        })
    } catch (error: any) {
        console.warn('[JUMIA CATALOG API]', error?.message || error)
        return NextResponse.json({
            success: false,
            connected: false,
            error: "Impossible de charger le catalogue Jumia pour le moment."
        })
    }
}
