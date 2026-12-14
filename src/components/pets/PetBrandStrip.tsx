import { Cpu, Award, ShieldCheck } from 'lucide-react'
import { Link } from '@/i18n/routing'
import { prisma } from '@/lib/prisma'
import { getCached } from '@/lib/cache'

const FALLBACK_BRANDS = [
  { name: 'Apple', description: 'iPhone, Mac & iPad', logo: '/uploads/brands/apple.svg' },
  { name: 'Samsung', description: 'Galaxy & Écrans', logo: '/uploads/brands/samsung.svg' },
  { name: 'Xiaomi', description: 'Redmi & POCO', logo: '/uploads/brands/xiaomi.svg' },
  { name: 'Dell', description: 'XPS & Latitude', logo: '/uploads/brands/dell.svg' },
  { name: 'HP', description: 'Spectre & Pavilion', logo: '/uploads/brands/hp.svg' },
  { name: 'Lenovo', description: 'Legion & ThinkPad', logo: '/uploads/brands/lenovo.svg' },
  { name: 'Asus', description: 'ROG & ZenBook', logo: '/uploads/brands/asus.svg' },
  { name: 'Sony', description: 'Audio Hi-Res & ANC', logo: '/uploads/brands/sony.svg' },
]

export default async function PetBrandStrip({ title }: { title: string }) {
  let brands: { name: string; description: string | null; logo: string | null }[] = []
  try {
    brands = await getCached(
      'brands:active-strip',
      () =>
        prisma.brand.findMany({
          where: { active: true },
          select: { name: true, description: true, logo: true },
          orderBy: [{ displayOrder: 'asc' }, { name: 'asc' }],
          take: 16,
        }),
      300
    )
  } catch {}

  const list = brands.length > 0 ? brands : FALLBACK_BRANDS

  return (
    <section className="border-y border-gray-200/80 bg-white py-10">
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <div className="flex flex-col items-center justify-between gap-4 md:flex-row">
          <div className="flex items-center gap-2">
            <Award className="h-5 w-5 text-[#1976D2]" />
            <p className="text-xs font-bold uppercase tracking-wider text-[#1A1C1F]">{title}</p>
          </div>
          <div className="flex items-center gap-2 text-xs text-gray-500">
            <ShieldCheck className="h-4 w-4 text-[#75C300]" />
            <span>100% de produits certifiés d’origine, neufs sous blister avec garantie constructeur</span>
          </div>
        </div>
        <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-8">
          {list.map((brand) => (
            <Link
              key={brand.name}
              href={'/products?brand=' + encodeURIComponent(brand.name)}
              className="flex flex-col items-center justify-center rounded-xl border border-gray-200 bg-gray-50/50 p-3.5 text-center transition hover:-translate-y-1 hover:border-[#1976D2] hover:bg-white hover:shadow-md"
            >
              {brand.logo ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={brand.logo}
                  alt={brand.name}
                  width={28}
                  height={28}
                  className="mb-2 h-7 w-7 object-contain"
                  loading="lazy"
                  decoding="async"
                />
              ) : (
                <Cpu className="mb-1.5 h-5 w-5 text-[#1976D2]" />
              )}
              <span className="text-xs font-bold text-[#1A1C1F]">{brand.name}</span>
              {brand.description && (
                <span className="mt-1 line-clamp-1 text-[10px] text-gray-500">{brand.description}</span>
              )}
            </Link>
          ))}
        </div>
      </div>
    </section>
  )
}
