import type { Locale } from '@/lib/i18n'

export type JournalArticle = { slug: string; title: string; excerpt: string; category: string; readTime: string; content: string[] }

const entries: Record<Locale, JournalArticle[]> = {
  fr: [
    { slug: 'comment-choisir-son-prochain-livre', title: "Choisir un smartphone", excerpt: "Trois critères pour comparer les modèles.", category: "Mobile", readTime: '1 min', content: ["Si vous filmez souvent, vérifiez la capacité de stockage et les options de sauvegarde.","Pour les déplacements, comparez le poids du téléphone et la capacité de sa batterie. Vérifiez aussi si un chargeur est fourni."] },
    { slug: 'bibliotheque-essentielle-chez-soi', title: "Un bureau adapté à votre ordinateur", excerpt: "Préparez votre espace de travail avant de choisir les accessoires.", category: "Informatique", readTime: '1 min', content: ["Mesurez la profondeur du bureau et la place disponible pour l’écran, le clavier et la souris.","Repérez les ports de votre ordinateur. Vérifiez que le câble ou la station d’accueil prend en charge votre écran et sa résolution."] },
    { slug: 'offrir-un-livre-au-maroc', title: "Offrir un accessoire utile", excerpt: "Quelques vérifications avant de choisir un cadeau.", category: "Accessoires", readTime: '1 min', content: ["Notez le modèle exact de l’appareil. Deux téléphones de la même gamme peuvent avoir des coques différentes.","Pour des écouteurs, demandez si la personne préfère un casque ou des embouts. Pour les appels, vérifiez la présence d’un micro."] },
  ],
  ar: [
    { slug: 'comment-choisir-son-prochain-livre', title: "كيف تختار هاتفك؟", excerpt: "ثلاثة معايير للمقارنة بين الهواتف.", category: "هواتف", readTime: 'دقيقة', content: ["إذا كنت تصوّر كثيراً، قارن مساحة التخزين وخيارات حفظ الصور.","إذا كنت تتنقل كثيراً، قارن وزن الهاتف وسعة البطارية وتحقق مما إذا كان الشاحن مرفقاً."] },
    { slug: 'bibliotheque-essentielle-chez-soi', title: "تجهيز مكتبك", excerpt: "اختر الإكسسوارات المناسبة لحاسوبك.", category: "حواسيب", readTime: 'دقيقة', content: ["قس المساحة المتاحة للشاشة ولوحة المفاتيح والفأرة.","تحقق من منافذ الحاسوب ودعم الكابل لدقة الشاشة التي اخترتها."] },
    { slug: 'offrir-un-livre-au-maroc', title: "هدية تناسب الجهاز", excerpt: "نصائح لاختيار إكسسوار مفيد.", category: "إكسسوارات", readTime: 'دقيقة', content: ["تحقق من طراز الهاتف قبل شراء الغطاء، فقد تختلف الأبعاد داخل السلسلة الواحدة.","عند شراء سماعات، اسأل عن الشكل المفضل وتحقق من وجود ميكروفون للمكالمات."] },
  ],
  en: [
    { slug: 'comment-choisir-son-prochain-livre', title: "Choosing a smartphone", excerpt: "Three things to compare before you buy.", category: "Mobile", readTime: '1 min', content: ["If you often record videos, compare storage capacity and backup options.","For travel, compare device weight and battery capacity. Check whether the charger is included."] },
    { slug: 'bibliotheque-essentielle-chez-soi', title: "Setting up a laptop desk", excerpt: "Plan your workspace before buying accessories.", category: "Computing", readTime: '1 min', content: ["Measure the space available for your screen, keyboard and mouse.","Check your laptop ports. Make sure your cable or dock supports the resolution of your monitor."] },
    { slug: 'offrir-un-livre-au-maroc', title: "Choosing a useful tech gift", excerpt: "Check compatibility before you buy.", category: "Accessories", readTime: '1 min', content: ["Find the exact phone model before choosing a case. Dimensions can differ even within the same series.","For headphones, ask about fit preferences. If the recipient takes frequent calls, check for a microphone."] },
  ],
}

export function getEditorialArticles(locale: Locale) { return entries[locale] }
export function getEditorialArticle(locale: Locale, slug: string) { return entries[locale].find((article) => article.slug === slug) }
