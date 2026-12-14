import { prisma } from '@/lib/prisma'
import { checkoutFields, parseCheckoutFields, sectionKeys, type CheckoutSections } from './checkout-fields'

export async function getCheckoutConfig() {
    const keys = checkoutFields.flatMap(([, key]) => [`form_show_${key}`, `form_require_${key}`])
    keys.push(...sectionKeys.map(key => `form_show_${key}`))
    const rows = await prisma.siteSettings.findMany({
        where: { key: { in: keys } }, select: { key: true, value: true },
    })
    const settings = Object.fromEntries(rows.map(row => [row.key, row.value ?? '']))
    const sections = {} as CheckoutSections
    for (const key of sectionKeys) sections[key] = settings[`form_show_${key}`] !== 'false'
    return { fields: parseCheckoutFields(settings), sections }
}

export async function getCheckoutFields() {
    return (await getCheckoutConfig()).fields
}
