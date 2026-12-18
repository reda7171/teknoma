'use server'

import { prisma } from '@/lib/prisma'
import { cookies, headers } from 'next/headers'
import bcrypt from 'bcryptjs'
import { z } from 'zod'
import crypto from 'crypto'
import { createAuditLog } from './audit'
import { rateLimit, getIpIdentifier } from '@/lib/rate-limit'
import { sendTelegramMessage } from '@/lib/telegram'
import { JWT_SECRET } from '@/lib/jwt-secret'

const LoginSchema = z.object({
    email: z.string().email('Email invalide'),
    password: z.string().min(1, 'Le mot de passe est requis'),
})

const ADMIN_LOGIN_ROLES = ['ADMIN', 'MANAGER', 'CONFIRMATOR', 'BLOG_MODERATOR', 'TEST']
const DIRECT_PORTAL_ROLES = ['SELLER', 'INFLUENCER']
const APPROVAL_TTL_MS = 10 * 60 * 1000

export type LoginResult =
    | { success: true; redirect: string }
    | { success: true; pendingApproval: true; requestId: string }
    | { success: false; error: string }

/**
 * Connexion admin
 */
export async function login(formData: FormData): Promise<LoginResult> {
    const email = formData.get('email') as string
    const password = formData.get('password') as string
    
    const ip = await getIpIdentifier()
    const limiter = await rateLimit(`login_${ip}`, { limit: 5, windowMs: 15 * 60 * 1000 }) // 5 essais par 15 min

    if (!limiter.success) {
        sendTelegramMessage(`🚨 *Alerte Sécurité*\nTrop de tentatives de connexion bloquées.\n🌐 IP: ${ip || 'Inconnue'}`).catch(console.error)
        return { success: false, error: "Trop de tentatives. Veuillez réessayer dans 15 minutes." }
    }

    try {
        const validatedData = LoginSchema.parse({ email, password })

        // Rechercher l'utilisateur
        const user = await prisma.user.findUnique({
            where: { email: validatedData.email },
        })

        if (!user) {
            sendTelegramMessage(`⚠️ *Tentative de connexion échouée*\nEmail inconnu: ${validatedData.email}\n🌐 IP: ${ip || 'Inconnue'}`).catch(console.error)
            return {
                success: false,
                error: 'Email ou mot de passe incorrect',
            }
        }

        // Vérifier le mot de passe
        const isPasswordValid = await bcrypt.compare(validatedData.password, user.password)

        if (!isPasswordValid) {
            sendTelegramMessage(`⚠️ *Tentative de connexion échouée*\nMot de passe incorrect pour: ${validatedData.email}\n🌐 IP: ${ip || 'Inconnue'}`).catch(console.error)
            return {
                success: false,
                error: 'Email ou mot de passe incorrect',
            }
        }

        if (!ADMIN_LOGIN_ROLES.includes(user.role) && !DIRECT_PORTAL_ROLES.includes(user.role)) {
            return { success: false, error: 'Accès non autorisé pour ce compte' }
        }

        // Sécurisation OWASP: Token signé avec HMAC
        const timestamp = Date.now().toString()
        const payload = `${user.id}:${timestamp}`
        const secret = JWT_SECRET || process.env.JWT_SECRET || 'tekno_ma_production_secure_jwt_secret_token_2026_super_strong_key_9988'
        
        let signature = ''
        if (typeof crypto !== 'undefined' && crypto.createHmac) {
            signature = crypto.createHmac('sha256', secret).update(payload).digest('hex')
        }
        
        const token = Buffer.from(`${payload}:${signature}`).toString('base64')

        const isProd = process.env.NODE_ENV === 'production'
        
        const telegram2faSetting = await prisma.siteSettings.findUnique({
            where: { key: 'telegram_admin_2fa' }
        })
        // Confirmation Telegram requise par défaut avant chaque connexion admin (sauf désactivation explicite)
        const requireTelegramApproval = telegram2faSetting?.value !== 'false'

        if (requireTelegramApproval && user.role !== 'INFLUENCER' && user.role !== 'SELLER') {
            // Créer une requête d'approbation
            const request = await prisma.adminAuthRequest.create({
                data: {
                    email: user.email,
                    ip: ip || 'Inconnue',
                    status: 'PENDING'
                }
            })

            const text = `🔐 <b>Demande d'accès Admin</b>\n\n` +
            `👤 <b>Utilisateur:</b> ${user.email}\n` +
            `🕒 <b>Date:</b> ${new Date().toLocaleString('fr-FR')}\n` +
            `🌐 <b>IP:</b> ${ip || 'Inconnue'}`
            
            const replyMarkup = {
                inline_keyboard: [
                    [
                        { text: '✅ Approuver', callback_data: `auth_approve:${request.id}` },
                        { text: '❌ Refuser', callback_data: `auth_reject:${request.id}` }
                    ]
                ]
            }

            let sentOk = false
            try {
                const tgResult = await sendTelegramMessage(text, undefined, undefined, replyMarkup)
                sentOk = Boolean(tgResult?.ok)
            } catch (e) {
                console.error('Erreur notification Telegram admin login:', e)
            }

            if (!sentOk) {
                await prisma.adminAuthRequest.delete({ where: { id: request.id } }).catch(() => {})
                return {
                    success: false,
                    error: "Impossible d'envoyer la demande de confirmation sur Telegram. Vérifiez la configuration du bot."
                }
            }

            return {
                success: true,
                pendingApproval: true,
                requestId: request.id
            } as any
        }

        const cookieStore = await cookies()
        cookieStore.set('admin-token', token, {
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production', // Forcer à false pour permettre l'accès admin via IP/HTTP
            sameSite: 'lax',
            maxAge: 60 * 60 * 24 * 7, // 7 jours
            path: '/',
        })

        // Stocker l'email pour l'audit (non sensible)
        cookieStore.set('admin-email', user.email, {
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production',
            sameSite: 'lax',
            maxAge: 60 * 60 * 24 * 7,
            path: '/',
        })

        // Stocker le rôle pour le middleware
        cookieStore.set('admin-role', user.role, {
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production',
            sameSite: 'lax',
            maxAge: 60 * 60 * 24 * 7,
            path: '/',
        })

        await createAuditLog({
            action: 'LOGIN',
            entity: 'AUTH',
            details: `Connexion réussie: ${user.email}`
        })

        // Enregistrer l'historique de connexion (standard)
        try {
            const headersList = await headers()
            const userAgent = headersList.get('user-agent')
            await prisma.loginHistory.create({
                data: {
                    userId: user.id,
                    ip: ip,
                    userAgent: userAgent
                }
            })
        } catch (e) {
            console.error('Error recording login history:', e)
        }

        if (user.role === 'SELLER') {
            try {
                const { notifyAdminOnSellerLogin } = await import('@/lib/whatsapp')
                notifyAdminOnSellerLogin(user, ip).catch(console.error)
            } catch (notifyErr) {
                console.error('Error triggering seller login notification:', notifyErr)
            }
        }

        return {
            success: true,
            redirect: user.role === 'INFLUENCER' ? '/influencer' : (user.role === 'SELLER' ? '/seller' : (user.role === 'TEST' ? '/admin/products' : '/admin')),
        }
    } catch (error) {
        console.error('Erreur lors de la connexion:', error)

        if (error instanceof z.ZodError) {
            return {
                success: false,
                error: error.issues[0].message,
            }
        }

        return {
            success: false,
            error: 'Une erreur est survenue lors de la connexion',
        }
    }
}

export async function checkApprovalStatus(requestId: string): Promise<LoginResult | { success: false, pending: true }> {
    const request = await prisma.adminAuthRequest.findUnique({ where: { id: requestId } })
    if (!request) return { success: false, error: 'Requête introuvable' }

    const approvalCutoff = new Date(Date.now() - APPROVAL_TTL_MS)
    if (request.createdAt < approvalCutoff) {
        return { success: false, error: 'Demande expirée, veuillez vous reconnecter' }
    }

    if (request.status === 'PENDING') return { success: false, pending: true }
    if (request.status === 'REJECTED') return { success: false, error: 'Accès refusé par le super admin' }
    if (request.status === 'CONSUMED') return { success: false, pending: true }

    if (request.status === 'APPROVED') {
        const claimed = await prisma.adminAuthRequest.updateMany({
            where: { id: requestId, status: 'APPROVED', createdAt: { gte: approvalCutoff } },
            data: { status: 'CONSUMED' }
        })
        if (claimed.count !== 1) {
            return { success: false, error: 'Demande déjà utilisée ou expirée' }
        }

        const user = await prisma.user.findUnique({ where: { email: request.email } })
        if (!user) return { success: false, error: 'Utilisateur introuvable' }
        if (!ADMIN_LOGIN_ROLES.includes(user.role)) {
            return { success: false, error: 'Rôle administrateur non autorisé' }
        }

        const timestamp = Date.now().toString()
        const payload = `${user.id}:${timestamp}`
        const secret = JWT_SECRET
        let signature = ''
        if (typeof crypto !== 'undefined' && crypto.createHmac) {
            signature = crypto.createHmac('sha256', secret).update(payload).digest('hex')
        }
        const token = Buffer.from(`${payload}:${signature}`).toString('base64')

        const cookieStore = await cookies()
        cookieStore.set('admin-token', token, {
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production',
            sameSite: 'lax',
            maxAge: 60 * 60 * 24 * 7,
            path: '/',
        })
        cookieStore.set('admin-email', user.email, {
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production',
            sameSite: 'lax',
            maxAge: 60 * 60 * 24 * 7,
            path: '/',
        })
        cookieStore.set('admin-role', user.role, {
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production',
            sameSite: 'lax',
            maxAge: 60 * 60 * 24 * 7,
            path: '/',
        })

        await createAuditLog({
            action: 'LOGIN',
            entity: 'AUTH',
            details: `Connexion réussie: ${user.email} (Approuvée via Telegram)`
        })

        try {
            const headersList = await headers()
            const userAgent = headersList.get('user-agent')
            await prisma.loginHistory.create({
                data: {
                    userId: user.id,
                    ip: request.ip,
                    userAgent: userAgent
                }
            })
        } catch (e) {
            console.error('Error recording login history:', e)
        }

        return {
            success: true,
            redirect: user.role === 'TEST' ? '/admin/products' : '/admin',
        }
    }
    return { success: false, error: 'Statut inconnu' }
}

/**
 * Déconnexion admin
 */
export async function logout() {
    try {
        const userId = await getAdminUser()
        if (userId) {
            const user = await prisma.user.findUnique({ where: { id: userId }, select: { email: true } })
            if (user?.email) {
                const { getWhatsAppAgents } = await import('@/lib/whatsapp-presence')
                const agents = await getWhatsAppAgents().catch(() => [])
                const agent = agents.find(a => a.email.trim().toLowerCase() === user.email.trim().toLowerCase())
                if (agent) {
                    const { setWhatsAppAvailability } = await import('@/lib/actions/whatsapp-presence')
                    await setWhatsAppAvailability(agent.id, false).catch(() => {})
                }
            }
        }
    } catch {
        // ignore presence error on logout
    }

    await createAuditLog({
        action: 'LOGOUT',
        entity: 'AUTH'
    })
    const cookieStore = await cookies()
    cookieStore.set('admin-token', '', { maxAge: 0, path: '/' })
    cookieStore.set('admin-email', '', { maxAge: 0, path: '/' })
    cookieStore.set('admin-role', '', { maxAge: 0, path: '/' })
}

/**
 * Vérifier si l'utilisateur est authentifié avec une validation basique du token
 */
export async function isAuthenticated(): Promise<boolean> {
    let cookieStore: any = null
    try { cookieStore = await cookies() } catch { return false }
    const token = cookieStore?.get('admin-token')?.value



    if (!token) return false

    try {
        // Décodage du token (format base64(userId:timestamp:signature))
        const decoded = Buffer.from(token, 'base64').toString('ascii')
        const [userId, timestamp, signature] = decoded.split(':')

        if (!userId || !timestamp || !signature) return false

        // Vérification de la signature HMAC
        const payload = `${userId}:${timestamp}`
        const secret = JWT_SECRET
        // OWASP: avertir si secret par défaut utilisé en production
        if (process.env.NODE_ENV === 'production' && !process.env.JWT_SECRET) {
            console.error('[SECURITY] JWT_SECRET manquant — token verification compromise!')
            return false
        }
        if (typeof crypto !== 'undefined' && crypto.createHmac) {
            const expectedSignature = crypto.createHmac('sha256', secret).update(payload).digest('hex')
            const expectedBuffer = Buffer.from(expectedSignature)
            const suppliedBuffer = Buffer.from(signature)
            if (expectedBuffer.length !== suppliedBuffer.length || !crypto.timingSafeEqual(expectedBuffer, suppliedBuffer)) return false
        }

        // Vérifier si le token a moins de 7 jours (sécurité supplémentaire)
        const tokenTime = Number(timestamp)
        const sevenDays = 7 * 24 * 60 * 60 * 1000
        const tokenAge = Date.now() - tokenTime
        if (!Number.isFinite(tokenTime) || tokenAge < 0 || tokenAge > sevenDays) return false

        return true
    } catch (e) {
        console.error(`[DEBUG] isAuthenticated error:`, e)
        return false
    }
}

/**
 * Assurer que l'utilisateur est un admin (lance une erreur sinon)
 * À utiliser au début des Server Actions sensibles
 */
export async function verifyAdmin() {
    const isAuth = await isAuthenticated()

    if (!isAuth) {
        throw new Error('Non autorisé - Accès administrateur requis')
    }

    const userId = await getAdminUser()
    if (!userId) {
        throw new Error('Non autorisé - Session administrateur invalide')
    }

    // Re-read the role for every protected operation so demotions and
    // revocations take effect immediately. Role cookies are only UI hints.
    const user = await prisma.user.findUnique({
        where: { id: userId },
        select: { role: true }
    })
    const staffRoles = ['ADMIN', 'MANAGER', 'SELLER', 'CONFIRMATOR', 'BLOG_MODERATOR', 'TEST']

    if (!user || !staffRoles.includes(user.role)) {
        throw new Error('Interdit - Permission administrateur requise')
    }
}

export async function getAdminUser() {
    if (!(await isAuthenticated())) return null

    const cookieStore = await cookies()
    const token = cookieStore.get('admin-token')?.value

    if (!token) return null

    try {
        const decoded = Buffer.from(token, 'base64').toString('ascii')
        const [userId] = decoded.split(':')
        return userId || null
    } catch {
        return null
    }
}

export async function getAdminRole() {
    const userId = await getAdminUser()
    if (!userId) return null

    const user = await prisma.user.findUnique({
        where: { id: userId },
        select: { role: true }
    })
    return user?.role || null
}

/**
 * Rôle de l'admin connecté + menus autorisés (onglet « Rôles & Permissions »).
 * allowed = null : pas de restriction configurée pour ce rôle.
 */
export async function getAdminAccess(): Promise<{ role: string | null; allowed: string[] | null; email: string | null; fullName: string | null }> {
    const userId = await getAdminUser()
    const user = userId
        ? await prisma.user.findUnique({
            where: { id: userId },
            select: { role: true, email: true, fullName: true }
        })
        : null

    const role = user?.role ?? await getAdminRole()
    const email = user?.email ?? null
    const fullName = user?.fullName ?? null

    if (!role || role === 'ADMIN') return { role, allowed: null, email, fullName }

    const setting = await prisma.siteSettings.findUnique({ where: { key: 'role_permissions' } })
    let permissions: Record<string, string[]> = {}
    try {
        permissions = JSON.parse(setting?.value || '{}')
    } catch {
        permissions = {}
    }
    const allowed = permissions[role]
    return { role, allowed: Array.isArray(allowed) ? allowed : null, email, fullName }
}

export async function resetPassword(email: string, newPassword: string): Promise<{ success: boolean; error?: string }> {
    try {
        if (!email || !newPassword) {
            return { success: false, error: 'Email et mot de passe requis' }
        }
        if (newPassword.length < 6) {
            return { success: false, error: 'Le mot de passe doit contenir au moins 6 caractères' }
        }

        const user = await prisma.user.findUnique({ where: { email } })
        if (!user) {
            return { success: false, error: 'Utilisateur introuvable' }
        }

        const hashedPassword = await bcrypt.hash(newPassword, 10)

        await prisma.user.update({
            where: { email },
            data: { password: hashedPassword }
        })

        await createAuditLog({
            action: 'UPDATE',
            entity: 'AUTH',
            details: `Réinitialisation du mot de passe pour: ${email}`
        })

        return { success: true }
    } catch (error) {
        console.error('Erreur lors de la réinitialisation du mot de passe:', error)
        return { success: false, error: 'Une erreur est survenue' }
    }
}

