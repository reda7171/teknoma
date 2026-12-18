import Image from 'next/image'
import { Link } from '@/i18n/routing'
import { normalizeImage } from '@/lib/utils'
import { ArrowRight, BookOpen, Calendar, Clock } from 'lucide-react'

export interface HomeBlogPost {
  id: string
  title: string
  slug: string
  excerpt: string | null
  coverImage: string | null
  category: string | null
  publishedAt: Date | string | null
  totalReadTime?: number
}

const BLOG_COPY = {
  fr: {
    badge: 'Guides & Actualités Tech',
    title: 'Derniers articles du blog',
    subtitle: 'Comparatifs, astuces et conseils pour bien choisir votre équipement au Maroc.',
    viewAll: 'Voir tous les articles',
    readMore: 'Lire l’article',
    minRead: 'min',
  },
  en: {
    badge: 'Tech Guides & News',
    title: 'Latest Blog Articles',
    subtitle: 'Reviews, tips and buying guides to choose the right tech gear in Morocco.',
    viewAll: 'View all articles',
    readMore: 'Read article',
    minRead: 'min',
  },
  ar: {
    badge: 'مقالات وأدلة تقنية',
    title: 'أحدث مقالات المدونة',
    subtitle: 'مقارنات ونصائح لاختيار أفضل الأجهزة والإكسسوارات في المغرب.',
    viewAll: 'عرض جميع المقالات',
    readMore: 'اقرأ المقال',
    minRead: 'د',
  },
} as const

export default function HomeBlogSection({
  posts,
  locale,
}: {
  posts: HomeBlogPost[]
  locale: string
}) {
  if (!posts || posts.length === 0) return null

  const t = BLOG_COPY[locale === 'en' ? 'en' : locale === 'ar' ? 'ar' : 'fr']
  const dateLocale = locale === 'ar' ? 'ar-MA' : locale === 'en' ? 'en-US' : 'fr-FR'

  return (
    <section
      aria-labelledby="home-blog-heading"
      className="mx-auto max-w-7xl px-5 py-14 sm:px-8"
    >
      <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#1976D2]/10 px-3 py-1 text-xs font-bold text-[#1976D2]">
            <BookOpen className="h-3.5 w-3.5" />
            {t.badge}
          </span>
          <h2
            id="home-blog-heading"
            className="mt-2.5 text-2xl font-black tracking-tight text-[#1A1C1F] sm:text-3xl"
          >
            {t.title}
          </h2>
          <p className="mt-1.5 max-w-2xl text-sm text-gray-600">
            {t.subtitle}
          </p>
        </div>

        <Link
          href="/blog"
          className="inline-flex shrink-0 items-center gap-2 self-start rounded-full border border-gray-200 bg-white px-4 py-2 text-xs font-bold text-[#1A1C1F] transition hover:border-[#1976D2] hover:text-[#1976D2] sm:self-auto"
        >
          <span>{t.viewAll}</span>
          <ArrowRight className="h-3.5 w-3.5 rtl:rotate-180" />
        </Link>
      </div>

      <div className="grid gap-6 md:grid-cols-3">
        {posts.map((post) => {
          const formattedDate = post.publishedAt
            ? new Date(post.publishedAt).toLocaleDateString(dateLocale, {
                day: 'numeric',
                month: 'short',
                year: 'numeric',
              })
            : null

          return (
            <article
              key={post.id}
              className="group flex flex-col overflow-hidden rounded-3xl border border-gray-200 bg-white transition hover:-translate-y-0.5 hover:border-[#1976D2]/40 hover:shadow-lg"
            >
              <Link
                href={`/blog/${post.slug}`}
                className="relative aspect-[16/10] w-full overflow-hidden bg-gray-100"
              >
                <Image
                  src={normalizeImage(post.coverImage || '/logo.png')}
                  alt={post.title}
                  fill
                  sizes="(max-width: 768px) 100vw, 33vw"
                  className="object-cover transition-transform duration-500 group-hover:scale-105"
                />
                {post.category && (
                  <span className="absolute start-3 top-3 rounded-full bg-white/95 px-2.5 py-1 text-[11px] font-bold text-[#1976D2] shadow-sm">
                    {post.category}
                  </span>
                )}
              </Link>

              <div className="flex flex-1 flex-col p-5">
                <div className="mb-2.5 flex items-center gap-3 text-[11px] font-medium text-gray-500">
                  {formattedDate && (
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="h-3.5 w-3.5 text-[#1976D2]" />
                      {formattedDate}
                    </span>
                  )}
                  {typeof post.totalReadTime === 'number' && post.totalReadTime > 0 && (
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5 text-[#75C300]" />
                      {post.totalReadTime} {t.minRead}
                    </span>
                  )}
                </div>

                <h3 className="line-clamp-2 text-base font-black leading-snug text-[#1A1C1F] transition-colors group-hover:text-[#1976D2]">
                  <Link href={`/blog/${post.slug}`}>{post.title}</Link>
                </h3>

                {post.excerpt && (
                  <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-gray-600">
                    {post.excerpt}
                  </p>
                )}

                <div className="mt-auto pt-4">
                  <Link
                    href={`/blog/${post.slug}`}
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-[#1976D2] hover:text-[#1565C0]"
                  >
                    <span>{t.readMore}</span>
                    <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5 rtl:rotate-180" />
                  </Link>
                </div>
              </div>
            </article>
          )
        })}
      </div>
    </section>
  )
}
