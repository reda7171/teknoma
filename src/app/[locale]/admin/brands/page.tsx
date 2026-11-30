import { getAdminBrands } from '@/lib/actions/brands'
import BrandsManager from '@/components/admin/BrandsManager'

export const dynamic = 'force-dynamic'

export default async function AdminBrandsPage({
  params,
}: {
  params: Promise<{ locale: string }>
}) {
  const { locale } = await params
  const brands = await getAdminBrands()

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-2 border-b border-gray-100 pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-4xl font-black tracking-tight text-black">
            Marques & Logos<span className="text-[#75C300]">.</span>
          </h1>
          <p className="mt-1 text-xs font-bold uppercase tracking-[0.18em] text-gray-400">
            Gestion des marques officielles Tekno Store et de leurs logos
          </p>
        </div>
      </div>

      <BrandsManager initialBrands={brands} locale={locale} />
    </div>
  )
}
