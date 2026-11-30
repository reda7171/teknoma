'use client'

import { useEffect, useState } from 'react'
import { Link } from '@/i18n/routing'
import { ShieldCheck, X } from 'lucide-react'
import { useLocale } from 'next-intl'
import { usePathname } from 'next/navigation'

const copy = {
  fr: {
    title: 'Vos préférences sur Tekno Store',
    text: 'Tekno Store utilise des données essentielles pour votre panier et votre session. Vous pouvez accepter ou refuser les outils de mesure et de marketing optionnels.',
    accept: 'Tout accepter',
    decline: 'Refuser les optionnels',
    privacy: 'Confidentialité',
    close: 'Fermer et refuser les optionnels',
  },
  en: {
    title: 'Your preferences on Tekno Store',
    text: 'Tekno Store uses essential data for your cart and session. You can accept or decline optional analytics and marketing tools.',
    accept: 'Accept all',
    decline: 'Decline optional',
    privacy: 'Privacy',
    close: 'Close and decline optional',
  },
  ar: {
    title: 'تفضيلاتك على Tekno Store',
    text: 'يستخدم متجر Tekno Store بيانات ضرورية للسلة والجلسة. يمكنك قبول أو رفض أدوات التحليل والتسويق الاختيارية.',
    accept: 'قبول الكل',
    decline: 'رفض الاختيارية',
    privacy: 'الخصوصية',
    close: 'إغلاق ورفض الاختيارية',
  },
}

export default function CookieConsent() {
  const locale=useLocale(),t=copy[locale as keyof typeof copy]||copy.fr,pathname=usePathname()
  const isAdmin=pathname?.split('/').includes('admin')
  const [visible,setVisible]=useState(false)
  useEffect(()=>{
    const show=()=>setVisible(!isAdmin)
    setVisible(!localStorage.getItem('cookie-consent')&&!isAdmin)
    window.addEventListener('tekno-open-consent',show)
    return()=>window.removeEventListener('tekno-open-consent',show)
  },[isAdmin])
  function choose(value:'accepted'|'declined') {
    localStorage.setItem('cookie-consent',value)
    window.dispatchEvent(new Event('tekno-consent-change'))
    setVisible(false)
  }
  if(!visible)return null
  return (
    <section
      role="region"
      aria-label={t.title}
      data-cookie-consent
      className="pets-store fixed bottom-4 end-4 z-[200] w-[calc(100%-2rem)] max-w-md rounded-2xl border border-gray-200 bg-white p-5 text-[#1A1C1F] shadow-2xl"
    >
      <div className="flex items-center gap-3">
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#75C300]/15 text-[#4e8200]">
          <ShieldCheck className="h-4 w-4" />
        </span>
        <h2 className="flex-1 text-sm font-black tracking-tight">{t.title}</h2>
        <button
          type="button"
          onClick={() => choose('declined')}
          aria-label={t.close}
          className="rounded-lg p-1.5 text-gray-400 transition-colors hover:bg-gray-100 hover:text-[#1A1C1F]"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
      <p className="mt-3 text-xs leading-6 text-gray-600">
        {t.text}{' '}
        <Link href="/privacy" className="font-bold text-[#1976D2] underline underline-offset-2 hover:text-[#1565C0]">
          {t.privacy}
        </Link>
      </p>
      <div className="mt-4 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => choose('accepted')}
          className="flex-1 rounded-full bg-[#75C300] px-4 py-2.5 text-xs font-black text-[#1A1C1F] transition hover:bg-[#68ad00] active:scale-95"
        >
          {t.accept}
        </button>
        <button
          type="button"
          onClick={() => choose('declined')}
          className="flex-1 rounded-full border border-gray-200 bg-gray-50 px-4 py-2.5 text-xs font-bold text-gray-700 transition hover:bg-gray-100"
        >
          {t.decline}
        </button>
      </div>
    </section>
  )
}
