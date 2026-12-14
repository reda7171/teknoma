import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { SiteFooter } from '@/components/site-footer'
import { SiteHeader } from '@/components/site-header'
import { BookImage } from '@/components/book-image'
import { getEditorialArticles } from '@/data/journal'
import { getHomeCatalog } from '@/lib/catalog'
import { copy, isLocale, locales } from '@/lib/i18n'

export const revalidate = 900

export function generateStaticParams() { return locales.map((locale) => ({ locale })) }

const extra = {
  fr: {"heroNote":"Sélection Tekno","manifesto":"Des appareils pour travailler, communiquer et se divertir.","categories":["Smartphones","Informatique","Audio"],"categoryText":["Pour les photos et les appels.","Pour le bureau et les déplacements.","Pour la musique et les podcasts."],"promiseTitle":"Du choix à la livraison","promiseText":"Choisissez vos appareils et faites-les livrer partout au Maroc.","journal":"Le journal Tekno","journalCta":"Tous les articles","stats":[["Livraison","Maroc"],["3","langues"],["Paiement","à réception"]]},
  ar: {"heroNote":"اختياراتنا","manifesto":"أجهزة للعمل والتواصل والترفيه.","categories":["هواتف","حواسيب","صوتيات"],"categoryText":["للتصوير والمكالمات.","للمكتب والتنقل.","للموسيقى والبودكاست."],"promiseTitle":"من الاختيار إلى التوصيل","promiseText":"اختر أجهزتك واستلمها في جميع أنحاء المغرب.","journal":"مجلة Tekno","journalCta":"جميع المقالات","stats":[["التوصيل","المغرب"],["3","لغات"],["الدفع","عند الاستلام"]]},
  en: {"heroNote":"Tekno picks","manifesto":"Devices for work, communication and entertainment.","categories":["Smartphones","Computers","Audio"],"categoryText":["For photos and calls.","For your desk and on the go.","For music and podcasts."],"promiseTitle":"From selection to delivery","promiseText":"Choose your devices and get them delivered across Morocco.","journal":"Tekno Journal","journalCta":"All articles","stats":[["Delivery","Morocco"],["3","languages"],["Payment","on delivery"]]},
} as const

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params
  if (!isLocale(locale)) return {}
  const content = locale === 'ar'
    ? { title: 'Tekno Store — إلكترونيات في المغرب', description: 'هواتف وحواسيب وإكسسوارات مع التوصيل إلى جميع مدن المغرب.' }
    : locale === 'en'
      ? { title: 'Tekno Store — Electronics in Morocco', description: 'Smartphones, computers and accessories, delivered across Morocco.' }
      : { title: 'Tekno Store — Électronique et high-tech au Maroc', description: 'Smartphones, ordinateurs et accessoires, livrés partout au Maroc.' }
  return {
    ...content,
    alternates: { canonical: `/${locale}`, languages: { fr: '/fr', ar: '/ar', en: '/en', 'x-default': '/fr' } },
    openGraph: { ...content, url: `/${locale}`, locale: locale === 'ar' ? 'ar_MA' : locale === 'en' ? 'en_MA' : 'fr_MA' },
  }
}

export default async function HomePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params
  if (!isLocale(locale)) notFound()
  const t = copy[locale]
  const x = extra[locale]
  const books = await getHomeCatalog(locale)
  const articles = getEditorialArticles(locale)
  const experience = locale === 'ar'
    ? { eyebrow: 'تجربة Tekno Store', title: 'من الاختيار إلى باب منزلك.', steps: [['01', 'اختيار مدروس', 'أجهزة تناسب احتياجاتك اليومية.'], ['02', 'طلب بسيط', 'تجربة شراء واضحة وآمنة بدون تعقيد.'], ['03', 'توصيل في المغرب', 'نوصّل طلبك بعناية إلى جميع المدن المغربية.']], cta: 'اختر منتجك' }
    : locale === 'en'
      ? { eyebrow: 'THE TEKNO EXPERIENCE', title: 'From our store to your door.', steps: [['01', 'Thoughtfully selected', 'Devices selected for everyday use.'], ['02', 'Effortless ordering', 'A clear and reassuring checkout, without unnecessary steps.'], ['03', 'Delivered across Morocco', 'Your products are carefully prepared and delivered nationwide.']], cta: 'Browse products' }
      : { eyebrow: 'L’EXPÉRIENCE TEKNO', title: 'De la boutique à votre porte.', steps: [['01', 'Choisi avec exigence', 'Des appareils sélectionnés pour un usage quotidien.'], ['02', 'Commandé simplement', 'Un parcours clair et rassurant, sans étapes inutiles.'], ['03', 'Livré partout au Maroc', 'Vos produits sont préparés avec soin puis livrés dans tout le Royaume.']], cta: 'Découvrir les produits' }

  return <div dir={locale === 'ar' ? 'rtl' : 'ltr'} lang={locale}>
    <SiteHeader locale={locale}/>
    <main id="main-content">
      <section className="hero shell"><div className="hero-copy"><p className="eyebrow">{t.heroEyebrow}</p><h1>{t.heroTitle}</h1><p className="hero-text">{t.heroText}</p><div className="actions"><Link className="button primary" href={`/${locale}/books`}>{t.primaryCta}</Link><Link className="text-link" href={`/${locale}/journal`}>{t.nav[4]} →</Link></div></div><div className="hero-art"><div className="arch"/>{books.slice(0, 2).map((book, index) => <Link className={`hero-book hero-book-${index + 1}`} href={book.href} key={book.id}><BookImage src={book.image} alt={book.imageAlt} title={book.title} priority={index === 0} sizes="190px"/></Link>)}<p className="edition-note">{x.heroNote}<br/><strong>{x.manifesto}</strong></p></div></section>

      <section className="stats-strip"><div className="shell">{x.stats.map(([value, label]) => <p key={label}><strong>{value}</strong><span>{label}</span></p>)}</div></section>

      <section className="selection shell" id="selection"><div className="section-heading"><div><p className="eyebrow">{t.sectionEyebrow}</p><h2>{t.sectionTitle}</h2></div><p>{t.sectionText}</p></div><div className="book-grid">{books.slice(0, 8).map((book) => <article className="book-card" key={book.id}><Link className="cover-link" href={book.href}><BookImage className="cover-image" src={book.image} alt={book.imageAlt} title={book.title} sizes="(max-width:560px) 46vw, 270px"/></Link><p className="book-author">{book.author}</p><h3>{book.title}</h3><p className="price">{book.price} MAD {book.originalPrice && book.originalPrice > book.price ? <del>{book.originalPrice} MAD</del> : null}</p></article>)}</div><Link className="button outline" href={`/${locale}/books`}>{t.viewAll}</Link></section>

      <section className="collection-panels shell">{x.categories.map((title, index) => <Link href={`/${locale}/books`} className={`collection-panel panel-${index + 1}`} key={title}><small>0{index + 1}</small><h2>{title}</h2><p>{x.categoryText[index]}</p><span>→</span></Link>)}</section>

      <section className="experience shell" aria-labelledby="experience-title"><div className="experience-intro"><p className="eyebrow">{experience.eyebrow}</p><h2 id="experience-title">{experience.title}</h2><Link className="text-link" href={`/${locale}/books`}>{experience.cta} →</Link></div><ol>{experience.steps.map(([number, title, text]) => <li key={number}><span>{number}</span><div><h3>{title}</h3><p>{text}</p></div></li>)}</ol></section>

      <section className="manifesto" id="maison"><div className="shell manifesto-grid"><p className="manifesto-mark">R</p><div><p className="eyebrow">LA MAISON TEKNO</p><h2>{x.promiseTitle}</h2><p>{x.promiseText}</p><div className="service-pills">{t.services.map((service) => <span key={service}>{service}</span>)}</div></div></div></section>

      <section className="home-journal shell"><div className="section-heading"><div><p className="eyebrow">TEKNO · JOURNAL</p><h2>{x.journal}</h2></div><Link className="text-link" href={`/${locale}/journal`}>{x.journalCta} →</Link></div><div className="home-journal-grid">{articles.map((article, index) => <article key={article.slug}><p className="journal-index">0{index + 1}</p><p className="eyebrow">{article.category} · {article.readTime}</p><h3><Link href={`/${locale}/journal/${article.slug}`}>{article.title}</Link></h3><p>{article.excerpt}</p></article>)}</div></section>

      <section className="newsletter shell"><p className="eyebrow">LETTRE TEKNO</p><h2>{t.newsletterTitle}</h2><p>{t.newsletterText}</p><form><label className="sr-only" htmlFor="email">{t.email}</label><input id="email" type="email" placeholder={t.email}/><button type="submit">{t.subscribe}</button></form></section>
    </main><SiteFooter locale={locale}/>
  </div>
}
