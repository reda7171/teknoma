'use client'

import { useState, useEffect } from 'react'
import { useRouter } from '@/i18n/routing'
import { useSearchParams } from 'next/navigation'
import { login, checkApprovalStatus } from '@/lib/actions/auth'
import { Lock, Mail, Clock } from 'lucide-react'

function safeRedirectPath(requested: string | null, fallback: string) {
    return requested?.startsWith('/') && !requested.startsWith('//') ? requested : fallback
}

export default function LoginPage() {
    const router = useRouter()
    const searchParams = useSearchParams()
    const [loading, setLoading] = useState(false)
    const [error, setError] = useState<string | null>(null)
    const [isWaitingApproval, setIsWaitingApproval] = useState(false)
    const [pendingRequestId, setPendingRequestId] = useState<string | null>(null)

    useEffect(() => {
        let eventSource: EventSource | undefined
        let pollTimer: ReturnType<typeof setInterval> | undefined
        let resolved = false
        let inFlight = false

        const finalizeApproval = async () => {
            if (!pendingRequestId || resolved || inFlight) return
            inFlight = true
            try {
                const result = await checkApprovalStatus(pendingRequestId)
                if (result.success && 'redirect' in result) {
                    resolved = true
                    eventSource?.close()
                    if (pollTimer) clearInterval(pollTimer)
                    const from = safeRedirectPath(searchParams.get('from'), result.redirect)
                    router.push(from)
                    router.refresh()
                } else if (!result.success && !('pending' in result && result.pending)) {
                    resolved = true
                    eventSource?.close()
                    if (pollTimer) clearInterval(pollTimer)
                    setIsWaitingApproval(false)
                    setPendingRequestId(null)
                    setError(('error' in result ? result.error : undefined) || 'Erreur lors de la validation')
                    setLoading(false)
                }
            } finally {
                inFlight = false
            }
        }

        if (isWaitingApproval && pendingRequestId) {
            eventSource = new EventSource(`/api/auth/stream?requestId=${pendingRequestId}`)

            eventSource.onmessage = async (event) => {
                try {
                    const data = JSON.parse(event.data)
                    if (data.status === 'APPROVED' || data.status === 'REJECTED') {
                        await finalizeApproval()
                    }
                } catch (err) {
                    console.error("Erreur parsing SSE", err)
                }
            }

            eventSource.onerror = () => {
                eventSource?.close()
            }

            // Repli par polling toutes les 2,5s si le flux SSE est mis en mémoire tampon
            pollTimer = setInterval(() => {
                finalizeApproval().catch(() => {})
            }, 2500)
        }

        return () => {
            eventSource?.close()
            if (pollTimer) clearInterval(pollTimer)
        }
    }, [isWaitingApproval, pendingRequestId, router, searchParams])

    async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
        e.preventDefault()
        setLoading(true)
        setError(null)

        const formData = new FormData(e.currentTarget)
        const result = await login(formData)

        if (result.success) {
            if ('pendingApproval' in result && result.pendingApproval) {
                setPendingRequestId(result.requestId)
                setIsWaitingApproval(true)
            } else if ('redirect' in result) {
                const from = safeRedirectPath(searchParams.get('from'), result.redirect)
                router.push(from)
                router.refresh()
            }
        } else {
            setError(result.error)
            setLoading(false)
        }
    }

    return (
        <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center p-4">
            <div className="w-full max-w-md">
                {/* Card */}
                <div className="bg-white rounded-2xl shadow-xl p-8">
                    {/* Logo */}
                    <div className="text-center mb-8">
                        <div className="inline-flex items-center justify-center w-16 h-16 bg-blue-600 rounded-full mb-4">
                            <Lock className="w-8 h-8 text-white" />
                        </div>
                        <h1 className="text-2xl font-bold text-gray-900">Tekno Store Admin</h1>
                        <p className="text-sm text-gray-600 mt-2">Connectez-vous à votre espace admin</p>
                    </div>

                    {/* Error Message */}
                    {error && (
                        <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg">
                            <p className="text-sm text-red-600">{error}</p>
                        </div>
                    )}

                    {/* Form or Waiting state */}
                    {isWaitingApproval ? (
                        <div className="text-center py-8">
                            <div className="inline-flex items-center justify-center w-16 h-16 bg-yellow-100 rounded-full mb-4 animate-pulse">
                                <Clock className="w-8 h-8 text-yellow-600" />
                            </div>
                            <h2 className="text-xl font-bold text-gray-900 mb-2">En attente d&apos;approbation</h2>
                            <p className="text-gray-600 mb-6">Veuillez confirmer ou refuser la connexion sur Telegram.</p>
                            <button
                                type="button"
                                onClick={() => {
                                    setIsWaitingApproval(false)
                                    setPendingRequestId(null)
                                    setLoading(false)
                                }}
                                className="rounded-lg border border-gray-300 px-4 py-2 text-xs font-semibold text-gray-700 hover:bg-gray-50 transition-colors"
                            >
                                Annuler
                            </button>
                        </div>
                    ) : (
                        <form onSubmit={handleSubmit} className="space-y-6">
                            {/* Email */}
                            <div>
                                <label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-2">
                                    Email
                                </label>
                                <div className="relative">
                                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                                        <Mail className="h-5 w-5 text-gray-400" />
                                    </div>
                                    <input
                                        type="email"
                                        id="email"
                                        name="email"
                                        required
                                        className="block w-full pl-10 pr-3 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                                        placeholder="admin@tekno.ma"
                                    />
                                </div>
                            </div>

                            {/* Password */}
                            <div>
                                <label htmlFor="password" className="block text-sm font-medium text-gray-700 mb-2">
                                    Mot de passe
                                </label>
                                <div className="relative">
                                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                                        <Lock className="h-5 w-5 text-gray-400" />
                                    </div>
                                    <input
                                        type="password"
                                        id="password"
                                        name="password"
                                        required
                                        className="block w-full pl-10 pr-3 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                                        placeholder="••••••••"
                                    />
                                </div>
                            </div>

                            {/* Submit Button */}
                            <button
                                type="submit"
                                disabled={loading}
                                className="w-full bg-blue-600 text-white py-3 px-4 rounded-lg font-medium hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                                {loading ? 'Connexion...' : 'Se connecter'}
                            </button>
                        </form>
                    )}

                </div>

                {/* Footer */}
                <p className="text-center text-sm text-gray-600 mt-6">
                    © 2026 Tekno Store. Tous droits réservés.
                </p>
            </div>
        </div>
    )
}
