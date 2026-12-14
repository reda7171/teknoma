'use client'

import Link from 'next/link'
import { FormEvent, useState } from 'react'
import type { Locale } from '@/lib/i18n'
import { useCart } from './cart-provider'

const labels = {
  fr: { title: 'Livraison', empty: 'Votre panier est vide.', back: 'Retour aux produits', name: 'Nom complet', phone: 'Téléphone', email: 'E-mail', city: 'Ville', address: 'Adresse complète', comment: 'Note', total: 'Sous-total', shipping: 'Livraison : 30 MAD, offerte dès 500 MAD', submit: 'Confirmer la commande', sending: 'Création de la commande…', success: 'Commande confirmée', thanks: 'Merci. Notre équipe vous contactera pour confirmer la livraison.', order: 'Numéro de commande' },
  ar: { title: 'معلومات التوصيل', empty: 'سلة المشتريات فارغة.', back: 'العودة إلى المنتجات', name: 'الاسم الكامل', phone: 'الهاتف', email: 'البريد الإلكتروني', city: 'المدينة', address: 'العنوان الكامل', comment: 'ملاحظة', total: 'المجموع المؤقت', shipping: 'التوصيل: 30 درهماً، مجاني ابتداءً من 500 درهم', submit: 'تأكيد الطلب', sending: 'جارٍ إنشاء الطلب…', success: 'تم تأكيد الطلب', thanks: 'شكراً. سيتواصل معك فريقنا لتأكيد التوصيل.', order: 'رقم الطلب' },
  en: { title: 'Delivery', empty: 'Your cart is empty.', back: 'Back to products', name: 'Full name', phone: 'Phone', email: 'Email', city: 'City', address: 'Full address', comment: 'Note', total: 'Subtotal', shipping: 'Delivery: 30 MAD, free from 500 MAD', submit: 'Confirm order', sending: 'Creating your order…', success: 'Order confirmed', thanks: 'Thank you. Our team will contact you to confirm delivery.', order: 'Order number' },
} as const

export type CheckoutFields = Record<'fullName' | 'phone' | 'email' | 'city' | 'address' | 'comment', { show: boolean; required: boolean }>

export function CheckoutForm({ locale, fields }: { locale: Locale; fields: CheckoutFields }) {
  const { items, subtotal, clear, ready } = useCart()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [orderId, setOrderId] = useState('')
  const t = labels[locale]
  const shippingCost = subtotal >= 500 ? 0 : 30
  if (!ready) return <main className="checkout shell" aria-busy="true"><div className="checkout-loading"/><div className="checkout-loading"/></main>
  if (orderId) return <main className="checkout-success shell"><p className="eyebrow">TEKNO</p><h1>{t.success}</h1><p>{t.thanks}</p><strong>{t.order}: {orderId.slice(0, 8).toUpperCase()}</strong></main>
  if (!items.length) return <main className="empty-cart shell"><h1>{t.title}</h1><p>{t.empty}</p><Link className="button primary" href={`/${locale}/books`}>{t.back}</Link></main>

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setLoading(true); setError('')
    const form = new FormData(event.currentTarget)
    const payload = Object.fromEntries(form.entries())
    try {
      const response = await fetch('/api/checkout', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...payload, items: items.map((item) => ({ productId: item.id, quantity: item.quantity })) }) })
      const result = await response.json()
      if (!response.ok || !result.success) throw new Error(result.error || 'Erreur')
      setOrderId(result.orderId); clear()
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Erreur') } finally { setLoading(false) }
  }

  return <main className="checkout shell"><div><p className="eyebrow">TEKNO CHECKOUT</p><h1>{t.title}</h1><form onSubmit={submit}>
    {fields.fullName.show && <label>{t.name}{fields.fullName.required && ' *'}<input name="fullName" autoComplete="name" minLength={2} required={fields.fullName.required}/></label>}
    {(fields.phone.show || fields.email.show) && <div className={fields.phone.show && fields.email.show ? 'form-row' : undefined}>
    {fields.phone.show && <label>{t.phone}{fields.phone.required && ' *'}<input name="phone" type="tel" inputMode="tel" autoComplete="tel" minLength={8} required={fields.phone.required}/></label>}
    {fields.email.show && <label>{t.email}{fields.email.required && ' *'}<input name="email" type="email" autoComplete="email" required={fields.email.required}/></label>}</div>}
    {fields.city.show && <label>{t.city}{fields.city.required && ' *'}<input name="city" autoComplete="address-level2" minLength={2} required={fields.city.required}/></label>}
    {fields.address.show && <label>{t.address}{fields.address.required && ' *'}<textarea name="address" autoComplete="street-address" required={fields.address.required}/></label>}
    {fields.comment.show && <label>{t.comment}{fields.comment.required && ' *'}<textarea name="comment" required={fields.comment.required}/></label>}
    {error ? <p className="form-error" role="alert">{error}</p> : null}<button className="button primary" disabled={loading} aria-busy={loading}>{loading ? t.sending : t.submit}</button></form></div><aside className="checkout-summary">{items.map((item) => <p key={item.id}><span>{item.quantity} × {item.title}</span><b>{item.quantity * item.price} MAD</b></p>)}<hr/><p><span>{t.total}</span><strong>{subtotal} MAD</strong></p><p><span>{locale === 'ar' ? 'التوصيل' : locale === 'en' ? 'Delivery' : 'Livraison'}</span><strong>{shippingCost ? `${shippingCost} MAD` : (locale === 'ar' ? 'مجاني' : locale === 'en' ? 'Free' : 'Offerte')}</strong></p><p className="checkout-grand-total"><strong>{locale === 'ar' ? 'المجموع' : locale === 'en' ? 'Total' : 'Total'}</strong><strong>{subtotal + shippingCost} MAD</strong></p><small>{t.shipping}</small></aside></main>
}
