'use client'

import { useState } from 'react'
import { updateMultipleSettings } from '@/lib/actions/site-settings'
import { checkoutFields, checkoutSections, sectionKeys, type CheckoutFields, type CheckoutSections } from '@/lib/checkout-fields'

export default function FormConfig({ initialData, initialSections, initialShowPayment, codEnabled }: {
    initialData: CheckoutFields
    initialSections: CheckoutSections
    initialShowPayment: boolean
    codEnabled: boolean
}) {
    const [showPayment, setShowPayment] = useState(initialShowPayment)
    const [sections, setSections] = useState(initialSections)
    const [fields, setFields] = useState(initialData)
    const [loading, setLoading] = useState(false)
    const [message, setMessage] = useState('')

    async function handleSubmit(e: React.FormEvent) {
        e.preventDefault()
        setLoading(true)
        setMessage('')
        try {
            const settings = checkoutFields.flatMap(([field, key]) => [
                { key: `form_show_${key}`, value: String(fields[field].show), category: 'form' },
                { key: `form_require_${key}`, value: String(fields[field].required), category: 'form' },
            ])
            settings.push({ key: 'form_show_payment', value: String(showPayment), category: 'form' })
            for (const key of sectionKeys) {
                settings.push({ key: `form_show_${key}`, value: String(sections[key]), category: 'form' })
            }
            const result = await updateMultipleSettings(settings)
            if (!result.success) throw new Error()
            setMessage('Configuration enregistrée.')
        } catch {
            setMessage('Erreur lors de la sauvegarde.')
        } finally {
            setLoading(false)
        }
    }

    return (
        <form onSubmit={handleSubmit} className="space-y-6">
            <fieldset disabled={loading} className="rounded-xl border border-gray-200 bg-gray-50 p-4 sm:p-6">
                <legend className="sr-only">Champs du checkout</legend>
                <div className="grid grid-cols-[1fr_auto_auto] items-center gap-x-3 sm:gap-x-8 text-sm text-gray-800">
                    <strong>Champ</strong><strong>Afficher</strong><strong>Obligatoire</strong>
                    {checkoutFields.map(([field, , label]) => (
                        <div key={field} className="col-span-3 grid grid-cols-subgrid items-center border-t border-gray-200 py-4 first-of-type:mt-4">
                            <span className="font-semibold">{label}</span>
                            {(['show', 'required'] as const).map(option => (
                                <input key={option} type="checkbox" className="mx-auto size-5 cursor-pointer disabled:opacity-30"
                                    aria-label={label + (option === 'show' ? ' — Afficher' : ' — Obligatoire')}
                                    checked={fields[field][option]} disabled={option === 'required' && !fields[field].show}
                                    onChange={event => {
                                        const checked = event.target.checked
                                        setMessage('')
                                        setFields(prev => ({
                                            ...prev,
                                            [field]: option === 'show'
                                                ? { show: checked, required: checked && prev[field].required }
                                                : { ...prev[field], required: checked },
                                        }))
                                    }} />
                            ))}
                        </div>
                    ))}
                </div>
                {!fields.phone.required && !fields.email.required && (
                    <p className="text-sm text-amber-800">Une commande pourra être passée sans téléphone ni email.</p>
                )}
            </fieldset>
            <fieldset disabled={loading} className="rounded-xl border border-gray-200 bg-gray-50 p-4 sm:p-6">
                <legend className="sr-only">Sections du checkout</legend>
                <div className="flex justify-between pb-3 text-sm font-bold text-gray-900">
                    <span>Sections du checkout</span><span>Afficher</span>
                </div>
                {sectionKeys.map(key => (
                    <label key={key} className="flex cursor-pointer items-center justify-between gap-4 border-t border-gray-200 py-4 text-sm font-semibold text-gray-800">
                        <span>{checkoutSections[key]}
                            {key === 'coupon' && <span className="mt-1 block font-normal text-gray-600">
                                Masquer la saisie du code conserve les remises automatiques.
                            </span>}
                        </span>
                        <input type="checkbox" className="mx-3 size-5 shrink-0" checked={sections[key]}
                            onChange={event => {
                                const checked = event.target.checked
                                setSections(prev => ({ ...prev, [key]: checked }))
                                setMessage('')
                            }} />
                    </label>
                ))}
            </fieldset>
            <div className="rounded-xl border border-gray-200 bg-gray-50 p-4 sm:p-6">
                <label className="flex cursor-pointer items-center justify-between gap-3 font-semibold text-gray-900">
                    Afficher la section Paiement
                    <input type="checkbox" className="size-5" checked={showPayment} disabled={loading}
                        onChange={event => {
                            setShowPayment(event.target.checked)
                            setMessage('')
                        }} />
                </label>
                <p className="mt-2 text-sm text-gray-600">
                    Si vous masquez cette section, le paiement à la livraison sera sélectionné automatiquement.
                    Les commandes entièrement numériques conservent le paiement à distance.
                </p>
                {!codEnabled && !showPayment && (
                    <p className="mt-2 text-sm text-amber-800">
                        La section restera visible tant que le paiement à la livraison est désactivé.
                    </p>
                )}
            </div>
            <button type="submit" disabled={loading} className="rounded-xl bg-black px-8 py-3 font-bold text-white">
                {loading ? 'Enregistrement…' : 'Enregistrer'}
            </button>
            <p role="status">{message}</p>
        </form>
    )
}
