import Link from 'next/link'
import type { Locale } from '@/lib/i18n'
import { locales } from '@/lib/i18n'

const labels = {
  fr: { line: 'La technologie au quotidien.', shop: 'Boutique', home: 'Accueil', all: 'Tous les produits', edit: 'La sélection', journal: 'Journal', house: 'La maison', service: 'Nos engagements', delivery: 'Livraison partout au Maroc', payment: 'Paiement à la réception', returns: 'Retour des produits défectueux', languages: 'Langues', rights: 'Tous droits réservés', country: 'Électronique et high-tech · Maroc' },
  ar: { line: 'التكنولوجيا في حياتك اليومية.', shop: 'المتجر', home: 'الرئيسية', all: 'كل المنتجات', edit: 'مختاراتنا', journal: 'المجلة', house: 'دار Tekno Store', service: 'التزاماتنا', delivery: 'توصيل إلى جميع مدن المغرب', payment: 'الدفع عند الاستلام', returns: 'إرجاع المنتجات المعيبة', languages: 'اللغات', rights: 'جميع الحقوق محفوظة', country: 'إلكترونيات · المغرب' },
  en: { line: 'Tech for everyday use.', shop: 'Shop', home: 'Home', all: 'All products', edit: 'The edit', journal: 'Journal', house: 'Our house', service: 'Our promises', delivery: 'Delivery across Morocco', payment: 'Cash on delivery', returns: 'Defective item returns', languages: 'Languages', rights: 'All rights reserved', country: 'Electronics · Morocco' },
} as const

export function SiteFooter({ locale }: { locale: Locale }) {
  const t = labels[locale]
  return <>
    <section className="footer-promises" aria-label={t.service}><div className="shell"><p><b>01</b>{t.delivery}</p><p><b>02</b>{t.payment}</p><p><b>03</b>{t.returns}</p></div></section>
    <footer className="site-footer"><div className="shell footer-grid">
      <div className="footer-brand"><Link className="wordmark inverse" href={`/${locale}`}><span>TEKNO</span><small>Tekno Store</small></Link><h2>{t.line}</h2><p>{t.country}</p></div>
      <nav aria-label={t.shop}><p className="footer-label">{t.shop}</p><Link href={`/${locale}`}>{t.home}</Link><Link href={`/${locale}/books`}>{t.all}</Link><Link href={`/${locale}#selection`}>{t.edit}</Link></nav>
      <nav aria-label={t.house}><p className="footer-label">{t.house}</p><Link href={`/${locale}/journal`}>{t.journal}</Link><Link href={`/${locale}#maison`}>{t.house}</Link></nav>
      <div className="footer-languages"><p className="footer-label">{t.languages}</p>{locales.map((item) => <Link className={item === locale ? 'active' : ''} href={`/${item}`} key={item}>{item.toUpperCase()}</Link>)}</div>
    </div><div className="shell footer-bottom"><span>© 2026 Tekno Store · {t.rights}</span><span>Casablanca · Morocco</span></div></footer>
  </>
}
