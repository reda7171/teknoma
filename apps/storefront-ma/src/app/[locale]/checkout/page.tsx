import Link from 'next/link'
import { notFound } from 'next/navigation'
import { CheckoutForm, type CheckoutFields } from '@/components/checkout-form'
import { isLocale } from '@/lib/i18n'

async function loadFields(): Promise<CheckoutFields> {
  const backend = process.env.TEKNO_BACKEND_URL
  if (backend) {
    try {
      const response = await fetch(`${backend.replace(/\/$/, '')}/api/storefront/v1/checkout`, {
        cache: 'no-store', signal: AbortSignal.timeout(5000),
      })
      if (response.ok) return await response.json()
    } catch {
      // Preserve the previous checkout when the settings endpoint is unavailable.
    }
  }
  const mandatory = { show: true, required: true }
  const optional = { show: true, required: false }
  return { fullName: mandatory, phone: mandatory, city: mandatory, address: mandatory, email: optional, comment: optional }
}

export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params
  if (!isLocale(locale)) notFound()
  return <div dir={locale === 'ar' ? 'rtl' : 'ltr'} lang={locale}><header className="site-header shell"><Link className="wordmark" href={`/${locale}`}><span>TEKNO</span><small>Tekno Store</small></Link><span className="secure-checkout">SSL · COD</span></header><CheckoutForm locale={locale} fields={await loadFields()}/></div>
}
