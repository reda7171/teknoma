import { getHomeSlides } from '@/lib/actions/home-slides'
import HomeSlidersManager from '@/components/admin/HomeSlidersManager'

export const dynamic = 'force-dynamic'

export default async function AdminSlidersPage() {
  const slides = await getHomeSlides()

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-2 border-b border-gray-100 pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-4xl font-black tracking-tight text-black">
            Sliders Accueil<span className="text-[#75C300]">.</span>
          </h1>
          <p className="mt-1 text-xs font-bold uppercase tracking-[0.18em] text-gray-400">
            Bannières plein écran après le menu sur la page d&apos;accueil
          </p>
        </div>
      </div>

      <HomeSlidersManager initialSlides={slides} />
    </div>
  )
}
