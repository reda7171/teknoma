// Modèles proposés lors de l’import des catégories SEO depuis l’administration.
function collection(h1: string, searchQuery: string, intro: string, categoryText: string) {
  return {
    title: h1 + ' | Tekno Store',
    h1, searchQuery, intro, categoryText,
    keyword: h1,
    description: intro,
    faq: [],
  }
}

export const seoPages: Record<string, Record<string, ReturnType<typeof collection>>> = {
  fr: {
    'smartphones-maroc': collection('Smartphones au Maroc', 'smartphone',
      'Comparez les smartphones disponibles chez Tekno Store au Maroc.',
      'Pour les photos et les vidéos, vérifiez le stockage. Pour vos déplacements, comparez aussi le poids et la capacité de la batterie.'),
    'ordinateurs-portables-maroc': collection('Ordinateurs portables au Maroc', 'portable',
      'Retrouvez les ordinateurs portables de Tekno Store pour les études et le travail.',
      'Comparez la mémoire, la taille de l’écran et les ports nécessaires pour vos accessoires.'),
    'accessoires-mobiles-maroc': collection('Accessoires mobiles au Maroc', 'chargeur',
      'Découvrez les chargeurs et accessoires pour votre téléphone.',
      'Vérifiez le connecteur, le câble fourni et la puissance de charge acceptée par votre appareil.'),
  },
  ar: {
    'hawatif-maroc': collection('هواتف ذكية في المغرب', 'smartphone',
      'قارن الهواتف المتوفرة في متجر Tekno Store بالمغرب.',
      'قارن مساحة التخزين وسعة البطارية ووزن الجهاز حسب استعمالك اليومي.'),
    'hawasib-maroc': collection('حواسيب محمولة في المغرب', 'portable',
      'اكتشف الحواسيب المحمولة للدراسة والعمل.',
      'قارن الذاكرة وحجم الشاشة والمنافذ التي تحتاجها لتوصيل أجهزتك.'),
    'accessoires-hawatif-maroc': collection('إكسسوارات الهواتف في المغرب', 'chargeur',
      'اكتشف شواحن الهواتف والإكسسوارات المتوفرة في متجرنا.',
      'تحقق من نوع الموصل وقدرة الشحن التي يدعمها هاتفك.'),
  },
  en: {
    'smartphones-morocco': collection('Smartphones in Morocco', 'smartphone',
      'Compare the smartphones available from Tekno Store in Morocco.',
      'Compare storage for photos and videos, battery capacity and device weight.'),
    'laptops-morocco': collection('Laptops in Morocco', 'portable',
      'Find laptops for study and work at Tekno Store.',
      'Compare memory, screen size and the ports you need for your accessories.'),
    'mobile-accessories-morocco': collection('Mobile accessories in Morocco', 'chargeur',
      'Explore phone chargers and accessories available in Morocco.',
      'Check the connector, included cable and charging power supported by your device.'),
  },
}
