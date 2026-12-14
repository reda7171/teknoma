import { getCommunityUser } from '@/lib/actions/community-auth'
import HeaderWithUser from '@/components/HeaderWithUser'
import Footer from '@/components/Footer'
import CheckoutClient from '@/components/checkout/CheckoutClient'
import { getCheckoutConfig } from '@/lib/get-checkout-fields'
import { getSetting } from '@/lib/actions/site-settings'

export default async function CheckoutPage() {
    const [user, { fields, sections }] = await Promise.all([getCommunityUser(), getCheckoutConfig()])
    const minAmount = await getSetting('min_order_amount', '0')
    const feature3For4 = await getSetting('feature_3_for_4', 'false')
    const shippingFee = await getSetting('shipping_fee', '30')
    const freeShippingThreshold = await getSetting('free_shipping_threshold', '500')
    
    const stripeEnabled = await getSetting('payment_stripe_enabled') === 'true'
    const paypalEnabled = await getSetting('payment_paypal_enabled') === 'true'
    const cmiEnabled = await getSetting('payment_cmi_enabled') === 'true'
    const [codEnabledStr, showPayment] = await Promise.all([
        getSetting('payment_cod_enabled'),
        getSetting('form_show_payment'),
    ])
    const codEnabled = codEnabledStr === 'true' || codEnabledStr === null // Default to true if not set
    const bankTransferEnabled = await getSetting('payment_bank_transfer_enabled') === 'true'
    const bankTransferAccountsRaw = await getSetting('payment_bank_transfer_accounts') || '[]'
    let bankTransferAccounts: { bankName: string; accountName: string; rib: string; logo?: string; qrCode?: string }[] = []
    try { bankTransferAccounts = JSON.parse(bankTransferAccountsRaw) } catch {}

    const userProps = user ? {
        fullName: user.fullName,
        email: user.email,
        image: user.image,
        credits: user.credits,
    } : null

    return (
        <div className="min-h-screen bg-pixio-cream">
            <HeaderWithUser />
            <CheckoutClient 
                user={userProps} 
                fields={fields}
                sections={sections}
                showPayment={showPayment !== 'false' || !codEnabled}
                minOrderAmount={Number(minAmount)}
                paymentSettings={{ stripeEnabled, codEnabled, paypalEnabled, cmiEnabled, bankTransferEnabled, bankTransferAccounts }}
                is3For4Active={feature3For4 === 'true'}
                shippingFee={Number(shippingFee) || 30}
                freeShippingThreshold={Number(freeShippingThreshold) || 500}
            />
            <Footer />
        </div>
    )
}
