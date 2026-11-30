'use client'

import { useRef } from 'react'
import { Star, CheckCircle2, ChevronLeft, ChevronRight } from 'lucide-react'

interface Testimonial {
  name: string
  device: string
  city: string
  rating: number
  date: string
  text: string
  badge: string
}

const REVIEWS: Record<string, Testimonial[]> = {
  fr: [
    {
      name: 'Salma Benali',
      device: 'MacBook Air M3 16GB',
      city: 'Casablanca',
      rating: 5,
      date: 'Il y a 2 jours',
      text: 'Commandé le matin, reçu le lendemain à Casablanca ! Le MacBook était neuf sous blister d’origine avec le scellé Apple intact. Pouvoir vérifier le colis avant de payer au livreur est super rassurant.',
      badge: 'Achat Vérifié · COD'
    },
    {
      name: 'Youssef El Amrani',
      device: 'iPhone 16 Pro Max 256GB',
      city: 'Rabat',
      rating: 5,
      date: 'Il y a 5 jours',
      text: 'Service impeccable. J’ai contacté l’équipe sur WhatsApp pour confirmer la disponibilité et j’ai été livré en 24h. L’iPhone est authentique et la garantie constructeur s’active parfaitement.',
      badge: 'Achat Vérifié'
    },
    {
      name: 'Kenza Tazi',
      device: 'AirPods Pro 2 MagSafe',
      city: 'Marrakech',
      rating: 5,
      date: 'Il y a 1 semaine',
      text: 'Très satisfaite de mon achat sur Tekno Store. Les AirPods sont 100% originaux avec détection immédiate sur iOS. Livraison rapide à Guéliz et emballage antichoc impeccable.',
      badge: 'Commande vérifiée'
    },
    {
      name: 'Mehdi Chraibi',
      device: 'ASUS ROG Strix G16 (RTX 4070)',
      city: 'Tanger',
      rating: 5,
      date: 'Il y a 2 semaines',
      text: 'Une bête de course pour le gaming et le dev ! Prix imbattable au Maroc et service client réactif qui m’a guidé sur les spécifications. Je recommande Tekno.ma les yeux fermés.',
      badge: 'Client Vérifié'
    },
    {
      name: 'Omar Berrada',
      device: 'Samsung Galaxy S24 Ultra 256GB',
      city: 'Fès',
      rating: 5,
      date: 'Il y a 3 jours',
      text: 'Livré à Fès en moins de 48h. Boîte scellée d’usine, S-Pen et appareil photo incroyables. Le livreur m’a laissé contrôler le carton avant le paiement en espèces.',
      badge: 'Achat Vérifié · COD'
    },
    {
      name: 'Hajar Mansouri',
      device: 'Apple Watch Ultra / Série 10',
      city: 'Agadir',
      rating: 5,
      date: 'Il y a 6 jours',
      text: 'Super expérience client ! L’équipe m’a conseillé sur la taille du boîtier et la compatibilité sur WhatsApp avant l’envoi. Reçue bien protégée à Agadir.',
      badge: 'Commande vérifiée'
    },
    {
      name: 'Amine Idrissi',
      device: 'Xiaomi Redmi Note Pro 256GB',
      city: 'Salé',
      rating: 5,
      date: 'Il y a 10 jours',
      text: 'Rapport qualité-prix imbattable et retrait rapide sans souci. Produit officiel avec facture et garantie 12 mois. Je rachèterai mes accessoires ici.',
      badge: 'Client Vérifié'
    },
    {
      name: 'Nadia Alaoui',
      device: 'Pack Chargeur GaN + SSD Externe',
      city: 'Meknès',
      rating: 5,
      date: 'Il y a 2 semaines',
      text: 'J’ai commandé un chargeur rapide Ugreen et un SSD Samsung pour mon travail. Tout fonctionne parfaitement et la charge est ultra rapide.',
      badge: 'Achat Vérifié'
    }
  ],
  en: [
    {
      name: 'Salma Benali',
      device: 'MacBook Air M3 16GB',
      city: 'Casablanca',
      rating: 5,
      date: '2 days ago',
      text: 'Ordered in the morning and delivered the next day in Casablanca! Brand new sealed Apple product. Paying upon delivery after checking the parcel is so reassuring.',
      badge: 'Verified Purchase · COD'
    },
    {
      name: 'Youssef El Amrani',
      device: 'iPhone 16 Pro Max 256GB',
      city: 'Rabat',
      rating: 5,
      date: '5 days ago',
      text: 'Outstanding service. Contacted WhatsApp support to confirm stock and received it within 24h. 100% original phone with genuine Apple warranty.',
      badge: 'Verified Purchase'
    },
    {
      name: 'Kenza Tazi',
      device: 'AirPods Pro 2 MagSafe',
      city: 'Marrakech',
      rating: 5,
      date: '1 week ago',
      text: 'Extremely happy with my purchase from Tekno Store. Seamless connection on iOS and fast express delivery in Marrakech.',
      badge: 'Verified Order'
    },
    {
      name: 'Mehdi Chraibi',
      device: 'ASUS ROG Strix G16 (RTX 4070)',
      city: 'Tangier',
      rating: 5,
      date: '2 weeks ago',
      text: 'A gaming powerhouse! Best price in Morocco and helpful support team. Highly recommend Tekno.ma to everyone.',
      badge: 'Verified Customer'
    },
    {
      name: 'Omar Berrada',
      device: 'Samsung Galaxy S24 Ultra 256GB',
      city: 'Fez',
      rating: 5,
      date: '3 days ago',
      text: 'Delivered to Fez in under 48 hours. Factory-sealed box and incredible camera. Being able to inspect the package before paying cash is awesome.',
      badge: 'Verified Purchase · COD'
    },
    {
      name: 'Hajar Mansouri',
      device: 'Apple Watch',
      city: 'Agadir',
      rating: 5,
      date: '6 days ago',
      text: 'Great customer care! They helped me pick the right case size on WhatsApp before shipping. Arrived safely in Agadir.',
      badge: 'Verified Order'
    },
    {
      name: 'Amine Idrissi',
      device: 'Xiaomi Redmi Note Pro 256GB',
      city: 'Salé',
      rating: 5,
      date: '10 days ago',
      text: 'Unbeatable value for money and official 12-month warranty included. Will definitely buy my next tech gear from Tekno Store.',
      badge: 'Verified Customer'
    },
    {
      name: 'Nadia Alaoui',
      device: 'GaN Fast Charger + External SSD',
      city: 'Meknes',
      rating: 5,
      date: '2 weeks ago',
      text: 'Bought a Ugreen fast charger and Samsung SSD for work. Everything works flawlessly and shipping was super quick.',
      badge: 'Verified Purchase'
    }
  ],
  ar: [
    {
      name: 'سلمى بنعلي',
      device: 'ماك بوك إير M3 بذاكرة 16GB',
      city: 'الدار البيضاء',
      rating: 5,
      date: 'منذ يومين',
      text: 'طلبت الجهاز في الصباح وتوصلت به في اليوم الموالي في الدار البيضاء! الجهاز أصلي وجديد بالعلبة المغلقة تماماً. ميزة الدفع عند الاستلام مريحة وموثوقة جداً.',
      badge: 'شراء موثق · دفع عند الاستلام'
    },
    {
      name: 'يوسف العمراني',
      device: 'آيفون 16 برو ماكس 256GB',
      city: 'الرباط',
      rating: 5,
      date: 'منذ 5 أيام',
      text: 'خدمة احترافية ممتازة. تواصلت مع فريق الدعم عبر واتساب لتأكيد الموديل وتم التوصيل خلال 24 ساعة. الهاتف أصلي وضمان آبل مفعل بشكل كامل.',
      badge: 'شراء موثق'
    },
    {
      name: 'كنزة التازي',
      device: 'سماعات إيربودز برو 2',
      city: 'مراكش',
      rating: 5,
      date: 'منذ أسبوع',
      text: 'تجربة ممتازة مع متجر Tekno Store. السماعات أصلية 100% وتم التعرف عليها فوراً في الآيفون. التوصيل كان سريعاً والتغليف محكم جداً.',
      badge: 'طلبية موثقة'
    },
    {
      name: 'مهدي الشرايبي',
      device: 'حاسوب ألعاب ASUS ROG Strix (RTX 4070)',
      city: 'طنجة',
      rating: 5,
      date: 'منذ أسبوعين',
      text: 'أداء خارق للألعاب والبرمجة! أفضل سعر مقارنة بالسوق المغربي وفريق متعاون جداً عبر واتساب. أنصح بـ Tekno.ma لكل عشاق التكنولوجيا.',
      badge: 'زبون موثق'
    },
    {
      name: 'عمر برادة',
      device: 'سامسونج جالكسي S24 ألترا 256GB',
      city: 'فاس',
      rating: 5,
      date: 'منذ 3 أيام',
      text: 'وصلت الطلبية إلى فاس في أقل من 48 ساعة. العلبة مغلقة بإحكام والهاتف أصلي 100% مع إمكانية معاينة الطرد قبل الدفع.',
      badge: 'شراء موثق · دفع عند الاستلام'
    },
    {
      name: 'هاجر المنصوري',
      device: 'ساعة Apple Watch',
      city: 'أكادير',
      rating: 5,
      date: 'منذ 6 أيام',
      text: 'معاملة راقية جداً! ساعدوني في اختيار المقاس المناسب عبر واتساب قبل الشحن ووصلتني الساعة مغلفة بعناية في أكادير.',
      badge: 'طلبية موثقة'
    },
    {
      name: 'أمين الإدريسي',
      device: 'شاومي ريدمي نوت برو 256GB',
      city: 'سلا',
      rating: 5,
      date: 'منذ 10 أيام',
      text: 'أفضل قيمة مقابل السعر مع ضمان 12 شهراً. تجربة شراء موثوقة وسريعة جداً، بالتأكيد سأكرر الشراء من Tekno Store.',
      badge: 'زبون موثق'
    },
    {
      name: 'نادية العلوي',
      device: 'شاحن سريع GaN + قرص SSD',
      city: 'مكناس',
      rating: 5,
      date: 'منذ أسبوعين',
      text: 'طلبت شاحن Ugreen السريع وقرص تخزين للعمل، الجودة ممتازة والتوصيل كان سريعاً لمكناس.',
      badge: 'شراء موثق'
    }
  ]
}

export default function PetTestimonials({
  locale,
  title,
  subtitle,
}: {
  locale: string
  title: string
  subtitle: string
}) {
  const reviews = REVIEWS[locale] || REVIEWS.fr
  const trackRef = useRef<HTMLDivElement>(null)

  const scrollByAmount = (dir: 'prev' | 'next') => {
    const el = trackRef.current
    if (!el) return
    const step = Math.min(el.clientWidth * 0.8, 680)
    const sign = dir === 'next' ? 1 : -1
    el.scrollBy({ left: locale === 'ar' ? -sign * step : sign * step, behavior: 'smooth' })
  }

  return (
    <section className="bg-white py-16 sm:py-20 border-b border-gray-200">
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <div className="mb-10 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-1.5 rounded-full border border-gray-200 bg-gray-50 px-3.5 py-1 text-xs font-bold text-[#1976D2]">
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-700" />
              <span>
                {locale === 'ar'
                  ? 'آراء زبناء Tekno Store الموثقة'
                  : locale === 'en'
                    ? 'Verified Tekno Store Reviews'
                    : 'Avis Clients Vérifiés Tekno Store'}
              </span>
            </div>
            <h2 className="mt-3 font-sans text-3xl font-bold tracking-tight text-[#1A1C1F] sm:text-4xl">
              {title}
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-gray-500">
              {subtitle}
            </p>
          </div>

          {/* Boutons navigation horizontale */}
          <div className="flex items-center gap-2 self-end">
            <button
              type="button"
              onClick={() => scrollByAmount('prev')}
              aria-label={locale === 'ar' ? 'السابق' : locale === 'en' ? 'Previous reviews' : 'Avis précédents'}
              className="flex h-10 w-10 items-center justify-center rounded-full border border-gray-200 bg-white text-[#1A1C1F] shadow-xs transition hover:border-[#1976D2] hover:text-[#1976D2]"
            >
              <ChevronLeft className="h-5 w-5 rtl:rotate-180" />
            </button>
            <button
              type="button"
              onClick={() => scrollByAmount('next')}
              aria-label={locale === 'ar' ? 'التالي' : locale === 'en' ? 'Next reviews' : 'Avis suivants'}
              className="flex h-10 w-10 items-center justify-center rounded-full border border-gray-200 bg-[#1A1C1F] text-[#75C300] shadow-xs transition hover:bg-black"
            >
              <ChevronRight className="h-5 w-5 rtl:rotate-180" />
            </button>
          </div>
        </div>

        {/* Carrousel horizontal */}
        <div
          ref={trackRef}
          className="flex gap-5 overflow-x-auto scroll-smooth snap-x snap-mandatory pb-4 no-scrollbar"
        >
          {reviews.map((rev, idx) => (
            <div
              key={idx}
              className="relative flex w-[85%] shrink-0 snap-start flex-col justify-between rounded-3xl border border-gray-200 bg-white p-6 shadow-xs transition hover:-translate-y-1 hover:shadow-md sm:w-[310px]"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <div className="flex text-amber-500">
                    {[...Array(rev.rating)].map((_, i) => (
                      <Star key={i} className="h-4 w-4 fill-current" />
                    ))}
                  </div>
                  <span className="text-[10px] text-gray-400 font-medium">{rev.date}</span>
                </div>

                <p className="mt-4 text-xs leading-relaxed text-gray-700">
                  &ldquo;{rev.text}&rdquo;
                </p>
              </div>

              <div className="mt-6 border-t border-gray-100 pt-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs font-bold text-[#1A1C1F]">{rev.name}</p>
                    <p className="text-[11px] text-[#1976D2] font-semibold">{rev.device}</p>
                    <p className="text-[10px] text-gray-500">{rev.city}</p>
                  </div>
                </div>
                <div className="mt-2.5 inline-flex items-center gap-1 rounded-full bg-[#75C300]/15 px-2 py-0.5 text-[10px] font-bold text-[#427000]">
                  <CheckCircle2 className="h-3 w-3 text-emerald-600" />
                  <span>{rev.badge}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
