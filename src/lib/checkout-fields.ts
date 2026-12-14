export const checkoutSections = {
    coupon: 'Code promo',
    products: 'Liste des articles et cadeaux',
    profile: 'Mémorisation des coordonnées de livraison',
    credits: 'Utilisation du solde client',
    benefits: 'Informations sur la livraison, le paiement et le service client',
    mobile: 'Barre de commande fixe sur mobile',
}

export type CheckoutSections = Record<keyof typeof checkoutSections, boolean>
export const sectionKeys = Object.keys(checkoutSections) as (keyof CheckoutSections)[]

export const checkoutFields = [
    ['fullName', 'name', 'Nom & Prénom'],
    ['phone', 'phone', 'Téléphone'],
    ['email', 'email', 'Adresse email'],
    ['address', 'address', 'Adresse de livraison'],
    ['city', 'city', 'Ville'],
    ['comment', 'note', 'Note / Commentaire'],
] as const

type Field = typeof checkoutFields[number][0]
export type CheckoutFields = Record<Field, { show: boolean; required: boolean }>

export function parseCheckoutFields(settings: Record<string, string>): CheckoutFields {
    const fields = {} as CheckoutFields
    for (const [field, key] of checkoutFields) {
        const show = (settings[`form_show_${key}`] ?? String(field !== 'email')) === 'true'
        const mandatory = field !== 'email' && field !== 'comment'
        fields[field] = { show, required: show && (settings[`form_require_${key}`] ?? String(mandatory)) === 'true' }
    }
    return fields
}

export function visibleValues<T extends Partial<Record<Field, string>>>(input: T, fields: CheckoutFields) {
    const values = { ...input }
    for (const [field] of checkoutFields) {
        if (!fields[field].show) Object.assign(values, { [field]: '' })
    }
    return values
}
