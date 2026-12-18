'use client'

import Link from 'next/link'
import { usePathname, useRouter, useParams } from 'next/navigation'
import { useState, useEffect, useMemo } from 'react'
import { logout, getAdminRole, getAdminAccess } from '@/lib/actions/auth'
import { ROLES_WITH_FIXED_ACCESS, isAdminPathAllowed, firstAllowedAdminPath } from '@/lib/admin-permissions'
import { getSettingsByCategory } from '@/lib/actions/site-settings'
import {
    LayoutDashboard,
    Award,
    BookOpen,
    Package,
    ShoppingCart,
    ShoppingBag,
    Users,
    LogOut,
    Quote,
    Repeat,
    AlertCircle,
    ShieldCheck,
    Ticket,
    MessageSquare,
    BarChart3,
    GripVertical,
    FileText,
    Banknote,
    TrendingUp,
    Settings,
    Crown,
    Gift,
    Share2,
    Store,
    Download,
    Monitor,
    ExternalLink,
    Menu,
    X,
    Languages,
    Search,
    Truck,
    Wrench,
    Sparkles,
    MessageCircle,
    Bookmark,
    Usb,
    Library,
    Database,
    ChevronDown,
    PanelLeftClose,
    PanelLeftOpen,
    Globe,
    Headset,
    Calendar,
    Wallet,
    Network,
    Bell,
    Mail,
    PhoneCall,
    Briefcase,
    Smartphone
} from 'lucide-react'

import OrderNotifications from '@/components/admin/OrderNotifications'
import LanguageSwitcher from '@/components/LanguageSwitcher'
import WhatsAppAvailabilityPopup from '@/components/admin/WhatsAppAvailabilityPopup'
import WhatsAppStatusButton from '@/components/admin/WhatsAppStatusButton'
import GlobalImeiSearch from '@/components/admin/GlobalImeiSearch'

export default function AdminLayout({
    children,
}: {
    children: React.ReactNode
}) {
    const { locale } = useParams()
    const lang = typeof locale === 'string' ? locale : 'fr'
    const [featureSettings, setFeatureSettings] = useState<Record<string, string>>({})
    const [sidebarOpen, setSidebarOpen] = useState(false)
    const [sidebarCollapsed, setSidebarCollapsed] = useState(true) // Collapsed by default
    const [userRole, setUserRole] = useState<string | null>(null)
    const [userEmail, setUserEmail] = useState<string | null>(null)
    const [userFullName, setUserFullName] = useState<string | null>(null)
    // Menus autorisés pour le rôle (null = aucune restriction configurée)
    const [allowedMenus, setAllowedMenus] = useState<string[] | null>(null)
    const [pendingJumiaCount, setPendingJumiaCount] = useState(0)
    const [expandedMenus, setExpandedMenus] = useState<Record<string, boolean>>({
        'Configuration': false
    })

    useEffect(() => {
        getSettingsByCategory('features')
            .then(setFeatureSettings)
            .catch(console.error)

        getAdminAccess().then(({ role, allowed, email, fullName }) => {
            setUserRole(role)
            setUserEmail(email)
            setUserFullName(fullName)
            if (role && !ROLES_WITH_FIXED_ACCESS.includes(role)) {
                setAllowedMenus(allowed ?? null)
            }
        }).catch(console.error)

        import('@/app/[locale]/admin/jumia-orders/actions').then(({ getPendingJumiaOrdersCount }) => {
            getPendingJumiaOrdersCount().then(setPendingJumiaCount).catch(console.error)
            const interval = setInterval(() => {
                getPendingJumiaOrdersCount().then(setPendingJumiaCount).catch(console.error)
            }, 60 * 1000) // update every minute
            return () => clearInterval(interval)
        })
    }, [])

    const toggleMenu = (name: string) => {
        if (sidebarCollapsed) {
            setSidebarCollapsed(false)
        }
        setExpandedMenus(prev => {
            if (prev[name]) {
                return {}
            }
            return { [name]: true }
        })
    }

    const features = useMemo(() => ({
        seller: featureSettings['feature_seller'] !== 'false',
        exchange: false,
        usb: false,
        kids: false,
        readingList: false,
        digital: false,
        packs: featureSettings['feature_packs'] !== 'false',
        pos: featureSettings['feature_pos'] !== 'false',
        deposer_liste: false,
    }), [featureSettings])

    const allNavigation = useMemo(() => [
        {
            name: 'Tableau de Bord',
            href: `/${lang}/admin`,
            icon: LayoutDashboard,
            children: [
                { name: 'Vue Globale', href: `/${lang}/admin`, icon: LayoutDashboard },
                { name: 'Sliders Accueil', href: `/${lang}/admin/sliders`, icon: Sparkles },
                { name: 'Planning & Tâches', href: `/${lang}/admin/planning`, icon: Calendar },
            ]
        },
        {
            name: 'Catalogue',
            href: `/${lang}/admin/products`,
            icon: BookOpen,
            children: [
                { name: 'Produits High-Tech', href: `/${lang}/admin/products`, icon: Smartphone },
                { name: 'Marques & Logos', href: `/${lang}/admin/brands`, icon: Award },
                { name: 'Catalogue Jumia', href: `/${lang}/admin/jumia-products`, icon: ShoppingBag },
                { name: 'Packs & Lots', href: `/${lang}/admin/packs`, icon: Package, featureKey: 'feature_packs' },
                { name: 'Entrepôts', href: `/${lang}/admin/warehouses`, icon: Package },
                { name: 'Inventaire Multi-Entrepôts', href: `/${lang}/admin/inventory`, icon: Package },
            ]
        },

        {
            name: 'Ventes & Opérations',
            href: `/${lang}/admin/orders`,
            icon: ShoppingCart,
            children: [
                { name: 'Commandes Web', href: `/${lang}/admin/orders`, icon: ShoppingCart },
                { name: 'Paniers Abandonnés', href: `/${lang}/admin/abandoned-carts`, icon: ShoppingCart },
                { name: 'Commandes Jumia', href: `/${lang}/admin/jumia-orders`, icon: ShoppingBag, badge: pendingJumiaCount },
                { name: 'Consignation (FBJ)', href: `/${lang}/admin/jumia-consignment`, icon: Package },
                { name: 'Point de Vente (POS)', href: `/${lang}/admin/pos`, icon: Monitor, featureKey: 'feature_pos' },
                { name: 'Centre d\'Appels', href: `/${lang}/admin/call-center`, icon: Headset },
                { name: 'Relances (Follow-up)', href: `/${lang}/admin/follow-up`, icon: MessageCircle },
                { name: 'Réservations', href: `/${lang}/admin/reservations`, icon: Bookmark },
                { name: 'Achats Fournisseurs', href: `/${lang}/admin/supplier-order`, icon: ShoppingBag },
            ]
        },
        {
            name: 'CRM & Utilisateurs',
            href: `/${lang}/admin/customers`,
            icon: Users,
            children: [
                { name: 'Clients', href: `/${lang}/admin/customers`, icon: Users },
                { name: 'Fournisseurs & Autres', href: `/${lang}/admin/suppliers`, icon: Briefcase },
                { name: 'Vendeurs / Partenaires', href: `/${lang}/admin/vendeurs`, icon: Store, featureKey: 'feature_seller' },
                { name: 'Équipe / Staff', href: `/${lang}/admin/users`, icon: ShieldCheck },
            ]
        },
        {
            name: 'Avis & Actualités',
            href: `/${lang}/admin/reviews`,
            icon: MessageSquare,
            children: [
                { name: 'Avis Clients', href: `/${lang}/admin/reviews`, icon: MessageSquare },
                { name: 'Commentaires', href: `/${lang}/admin/comments`, icon: MessageCircle },
                { name: 'Signalements', href: `/${lang}/admin/reports`, icon: AlertCircle },
                { name: 'Blog & Actualités', href: `/${lang}/admin/posts`, icon: FileText },
            ]
        },
        {
            name: 'Marketing & Promos',
            href: `/${lang}/admin/marketing`,
            icon: Sparkles,
            children: [
                { name: 'Campagnes & Offres', href: `/${lang}/admin/marketing`, icon: Sparkles },
                { name: 'Notifications Push', href: `/${lang}/admin/push-campaigns`, icon: Bell },
                { name: 'Mailing / Newsletters', href: `/${lang}/admin/mailing`, icon: Mail },
                { name: 'Codes Promo', href: `/${lang}/admin/coupons`, icon: Ticket },
                { name: 'Leads Panier (-10%)', href: `/${lang}/admin/promo-leads`, icon: PhoneCall },
                { name: 'Passerelle WhatsApp QR', href: `/${lang}/admin/whatsapp-gateway`, icon: MessageCircle },
                { name: 'Affiliation', href: `/${lang}/admin/affiliates`, icon: Share2 },
                { name: 'Cartes Cadeaux', href: `/${lang}/admin/gifts`, icon: Gift },
            ]
        },
        {
            name: 'Rapports & Analyse',
            href: `/${lang}/admin/analytics`,
            icon: BarChart3,
            children: [
                { name: 'Statistiques', href: `/${lang}/admin/analytics`, icon: BarChart3 },
                { name: 'Revenus & Finances', href: `/${lang}/admin/finance`, icon: Banknote },
                { name: 'Cashflow', href: `/${lang}/admin/cashflow`, icon: Wallet },
                { name: 'Trafic & Acquisition', href: `/${lang}/admin/traffic`, icon: TrendingUp },
            ]
        },
        {
            name: 'Référencement',
            href: `/${lang}/admin/seo`,
            icon: Search,
            children: [
                { name: 'Catégories SEO (Packs)', href: `/${lang}/admin/seo-categories`, icon: Package },
                { name: 'SEO', href: `/${lang}/admin/seo`, icon: Search },
                { name: 'AEO', href: `/${lang}/admin/aeo`, icon: MessageCircle },
                { name: 'GEO (IA)', href: `/${lang}/admin/geo`, icon: Globe },

                { name: 'Bot Facebook', href: `/${lang}/admin/seo/facebook-bot`, icon: Sparkles },
            ]
        },
        {
            name: 'Système & Config',
            href: `/${lang}/admin/config`,
            icon: Settings,
            children: [
                { name: 'Paramètres Généraux', href: `/${lang}/admin/settings`, icon: Settings },
                { name: 'Navigation Site', href: `/${lang}/admin/menus`, icon: GripVertical },
                { name: 'Page d\'Accueil', href: `/${lang}/admin/config/homepage`, icon: LayoutDashboard },
                { name: 'Page Checkout', href: `/${lang}/admin/config/form`, icon: Settings },
                { name: 'Modes de Paiement', href: `/${lang}/admin/config/payment-methods`, icon: Banknote },
                { name: 'Logistique & Livraison', href: `/${lang}/admin/config/delivery`, icon: Truck },
                { name: 'API & Intégrations', href: `/${lang}/admin/config/api`, icon: Sparkles },
                { name: 'Config Jumia', href: `/${lang}/admin/config/jumia`, icon: ShoppingBag },
                { name: 'Config n8n', href: `/${lang}/admin/config/n8n`, icon: Repeat },
                { name: 'Telegram Bot', href: `/${lang}/admin/config/telegram`, icon: MessageCircle },
                { name: 'Config POS', href: `/${lang}/admin/config/pos`, icon: Monitor, featureKey: 'feature_pos' },
                { name: 'Google Adsense', href: `/${lang}/admin/config/adsense`, icon: Banknote },
                { name: 'Traductions', href: `/${lang}/admin/translations`, icon: Languages },
                { name: 'Audit Log', href: `/${lang}/admin/audit`, icon: ShieldCheck },
                { name: 'Base de données', href: `/${lang}/admin/database`, icon: Database },
            ]
        }
    ], [lang])

    const isFeatureEnabled = (key: string) => {
        // @ts-ignore
        return !!features[key.replace('feature_', '')]
    }

    const navigation = useMemo(() => {
        let filteredNav = allNavigation.map(item => ({
            ...item,
            // @ts-ignore
            children: item.children ? item.children.filter(child => !child.featureKey || isFeatureEnabled(child.featureKey)) : []
        })).filter(item =>
            // @ts-ignore
            !item.featureKey || isFeatureEnabled(item.featureKey)
        )

        if (userRole === 'CONFIRMATOR') {
            filteredNav = filteredNav.filter(item => item.name === 'Ventes & Opérations' || item.name === 'Tableau de Bord')
            filteredNav = filteredNav.map(item => {
                if (item.name === 'Ventes & Opérations') {
                    return {
                        ...item,
                        children: item.children.filter(child => child.name === 'Commandes Web')
                    }
                }
                return item
            })
        }

        if (userRole === 'SELLER') {
            filteredNav = filteredNav.filter(item =>
                item.name === 'Tableau de Bord' ||
                item.name === 'Catalogue' ||
                item.name === 'Ventes & Opérations'
            )
            filteredNav = filteredNav.map(item => {
                if (item.name === 'Tableau de Bord') {
                    return {
                        ...item,
                        children: item.children.filter(child => child.name === 'Vue Globale')
                    }
                }
                if (item.name === 'Catalogue') {
                    return {
                        ...item,
                        children: item.children.filter(child => child.name === 'Livres Physiques')
                    }
                }
                if (item.name === 'Ventes & Opérations') {
                    return {
                        ...item,
                        children: item.children.filter(child => child.name === 'Commandes Web')
                    }
                }
                return item
            })
        }

        if (userRole === 'TEST') {
            filteredNav = filteredNav.filter(item => item.name === 'Catalogue')
        }

        // Rôles configurés dans « Rôles & Permissions » (/admin/users)
        if (allowedMenus) {
            filteredNav = filteredNav
                .map(item => ({
                    ...item,
                    children: item.children.filter(child => isAdminPathAllowed(child.href, allowedMenus))
                }))
                .filter(item => item.children.length > 0)
        }

        return filteredNav
    }, [allNavigation, features, userRole, allowedMenus])

    const pathname = usePathname()
    const router = useRouter()

    // Empêche l'accès direct par URL à une page non autorisée pour ce rôle
    useEffect(() => {
        if (!pathname || pathname.endsWith('/admin/login')) return
        if (userRole === 'TEST') {
            if (!isAdminPathAllowed(pathname, ['books', 'packs'])) {
                router.replace(`/${lang}/admin/products`)
            }
            return
        }
        if (!allowedMenus) return
        if (isAdminPathAllowed(pathname, allowedMenus)) return
        const target = firstAllowedAdminPath(allowedMenus)
        if (target && `/${lang}${target}` !== pathname) {
            router.replace(`/${lang}${target}`)
        }
    }, [pathname, allowedMenus, userRole, lang, router])

    useEffect(() => {
        navigation.forEach(item => {
            if (item.children && item.children.some(child => pathname === child.href)) {
                setExpandedMenus(prev => {
                    if (prev[item.name] && Object.keys(prev).length === 1) return prev;
                    return { [item.name]: true };
                })
                // Open sidebar if child is active to show it
                setSidebarCollapsed(false);
            }
        })
    }, [pathname, navigation])

    useEffect(() => {
        setSidebarOpen(false)

        if (!pathname?.endsWith('/admin/login')) {
            getAdminRole().then(role => {
                const staffRoles = ['ADMIN', 'MANAGER', 'SELLER', 'CONFIRMATOR', 'BLOG_MODERATOR', 'TEST']
                if (!role || !staffRoles.includes(role)) {
                    router.push(`/${lang}/admin/login`)
                }
            }).catch(console.error)
        }
    }, [pathname, lang, router])

    async function handleLogout() {
        await logout()
        router.push(`/${lang}/admin/login`)
        router.refresh()
    }

    const isLoginPage = pathname?.endsWith('/admin/login')

    if (isLoginPage) {
        return (
            <div className="min-h-screen bg-gray-50">
                <main>
                    {children}
                </main>
            </div>
        )
    }

    const renderSidebarContent = (isCollapsed: boolean) => (
        <div className="flex flex-col h-full overflow-hidden">
            {/* Logo & Toggle */}
            <div className={`flex items-center ${isCollapsed ? 'justify-center flex-col py-4 gap-4' : 'justify-between px-5 md:px-8'} h-16 md:h-20 shrink-0`}>
                <div className="flex items-center gap-3">
                    <div className="w-9 h-9 bg-black rounded-xl flex items-center justify-center shrink-0">
                        <span className="text-white text-lg font-black italic">T</span>
                    </div>
                    {!isCollapsed && <h1 className="text-lg font-black text-slate-900 tracking-tight">Tekno Store<span className="text-blue-600">.</span></h1>}
                </div>

                <div className="flex items-center gap-2">
                    {!isCollapsed && <OrderNotifications />}

                    {/* Bouton fermer sur mobile */}
                    <button
                        onClick={() => setSidebarOpen(false)}
                        aria-label="Fermer le menu"
                        className="md:hidden p-1.5 rounded-lg text-slate-500 hover:bg-slate-100"
                    >
                        <X className="w-5 h-5" />
                    </button>

                    {/* Toggle Desktop */}
                    <button
                        onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
                        aria-label={isCollapsed ? "Agrandir le menu" : "Réduire le menu"}
                        className={`hidden md:flex p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 transition-colors ${isCollapsed ? 'mt-2' : ''}`}
                        title={isCollapsed ? "Agrandir" : "Réduire"}
                    >
                        {isCollapsed ? <PanelLeftOpen className="w-5 h-5" /> : <PanelLeftClose className="w-5 h-5" />}
                    </button>
                </div>
            </div>

            {/* Navigation */}
            <nav className={`flex-1 ${isCollapsed ? 'px-2' : 'px-3 md:px-4'} pb-6 space-y-1 overflow-y-auto custom-scrollbar`} suppressHydrationWarning>
                {!isCollapsed && <div className="mb-4 px-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-4">Menu Principal</div>}
                {isCollapsed && <div className="h-4"></div>}

                {navigation.map((item) => {
                    // @ts-ignore
                    const hasChildren = item.children && item.children.length > 0
                    const isExact = pathname === item.href
                    const isParent = hasChildren
                        // @ts-ignore
                        ? item.children.some(child => {
                            if (child.href === `/${lang}/admin`) return pathname === child.href
                            return pathname === child.href || pathname.startsWith(child.href + '/')
                        })
                        : pathname.startsWith(item.href + '/') && item.href !== `/${lang}/admin`
                    const isActive = isExact || isParent
                    const Icon = item.icon

                    return (
                        <div key={item.name} className="space-y-1 relative group/nav">
                            {hasChildren ? (
                                <div
                                    onClick={() => toggleMenu(item.name)}
                                    className={`
                                        flex items-center py-3 md:py-2.5 text-sm font-semibold rounded-xl transition-all duration-200 cursor-pointer
                                        ${isCollapsed ? 'justify-center px-0' : 'px-4'}
                                        ${isActive
                                            ? 'bg-blue-600 text-white shadow-md shadow-blue-200'
                                            : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                                        }
                                    `}
                                    title={isCollapsed ? item.name : undefined}
                                >
                                    <Icon className={`w-5 h-5 transition-colors ${isCollapsed ? '' : 'mr-3'} ${isActive ? 'text-white' : 'text-slate-400 group-hover/nav:text-slate-600'}`} />
                                    {!isCollapsed && <span className="flex-1">{item.name}</span>}
                                    {!isCollapsed && <ChevronDown className={`w-4 h-4 transition-transform duration-200 ${expandedMenus[item.name] ? 'rotate-180' : ''}`} />}
                                </div>
                            ) : (
                                <Link
                                    href={item.href}
                                    onClick={() => setSidebarOpen(false)}
                                    className={`
                                        flex items-center py-3 md:py-2.5 text-sm font-semibold rounded-xl transition-all duration-200
                                        ${isCollapsed ? 'justify-center px-0' : 'px-4'}
                                        ${isActive
                                            ? 'bg-blue-600 text-white shadow-md shadow-blue-200'
                                            : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                                        }
                                    `}
                                    title={isCollapsed ? item.name : undefined}
                                >
                                    <Icon className={`w-5 h-5 transition-colors ${isCollapsed ? '' : 'mr-3'} ${isActive ? 'text-white' : 'text-slate-400 group-hover/nav:text-slate-600'}`} />
                                    {!isCollapsed && <span className="flex-1">{item.name}</span>}
                                    {!isCollapsed && isActive && !hasChildren && (
                                        <div className="w-1.5 h-1.5 rounded-full bg-white/40 animate-pulse ml-2" />
                                    )}
                                </Link>
                            )}

                            {/* Tooltip for collapsed mode on hover */}
                            {isCollapsed && (
                                <div className="absolute left-full top-1/2 -translate-y-1/2 ml-2 px-3 py-1.5 bg-gray-900 text-white text-xs font-bold rounded-lg opacity-0 invisible group-hover/nav:opacity-100 group-hover/nav:visible transition-all whitespace-nowrap z-50 shadow-xl pointer-events-none">
                                    {item.name}
                                </div>
                            )}

                            {!isCollapsed && hasChildren && expandedMenus[item.name] && (
                                <div className="ml-4 mt-1 space-y-1 border-l-2 border-slate-100 pl-4 py-1">
                                    {item.children.map((child) => {
                                        const isChildActive = pathname === child.href
                                        const ChildIcon = child.icon

                                        return (
                                            <Link
                                                key={child.name}
                                                href={child.href}
                                                onClick={() => setSidebarOpen(false)}
                                                className={`
                                                    flex items-center px-4 py-3 md:py-2 text-sm md:text-xs font-semibold rounded-lg transition-all
                                                    ${isChildActive
                                                        ? 'text-blue-600 bg-blue-50/50'
                                                        : 'text-slate-500 hover:bg-slate-50 hover:text-slate-800'
                                                    }
                                                `}
                                            >
                                                <ChildIcon className={`w-4 h-4 mr-3 ${isChildActive ? 'text-blue-600' : 'text-slate-400'}`} />
                                                <span className="flex-1">{child.name}</span>
                                                {typeof child.badge === 'number' && child.badge > 0 && (
                                                    <span className={`ml-auto px-1.5 py-0.5 rounded-full text-[10px] font-bold ${isChildActive ? 'bg-blue-600 text-white' : 'bg-orange-500 text-white'}`}>
                                                        {child.badge}
                                                    </span>
                                                )}
                                            </Link>
                                        )
                                    })}
                                </div>
                            )}
                        </div>
                    )
                })}
            </nav>

            {/* User Section */}
            <div className={`p-4 ${isCollapsed ? 'md:p-2' : 'md:p-6'} bg-slate-50/50 border-t border-slate-100 shrink-0`}>
                {!isCollapsed && (
                    <>
                        <div className="flex items-center justify-between mb-4">
                            <LanguageSwitcher upward={true} />
                        </div>
                        <div className="flex items-center gap-3 mb-4 p-2 rounded-2xl bg-white border border-slate-100 shadow-sm">
                            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-500 to-blue-700 flex items-center justify-center shadow-lg shadow-blue-100 shrink-0">
                                <span className="text-sm font-bold text-white tracking-widest">
                                    {(userFullName || (userRole === 'TEST' ? 'OP' : userRole) || 'AD').slice(0, 2).toUpperCase()}
                                </span>
                            </div>
                            <div className="flex-1 min-w-0">
                                <p className="text-sm font-bold text-slate-900 truncate">
                                    {userRole === 'TEST'
                                        ? 'Opérateur'
                                        : userRole === 'MANAGER'
                                          ? 'Manager'
                                          : userRole === 'CONFIRMATOR'
                                            ? 'Confirmateur'
                                            : userRole === 'BLOG_MODERATOR'
                                              ? 'Modérateur Blog'
                                              : userRole === 'SELLER'
                                                ? 'Vendeur'
                                                : 'Administrateur'}
                                </p>
                                <p className="text-[10px] text-slate-500 font-medium truncate">
                                    {userEmail || 'Contact.tekno.ma@gmail.com'}
                                </p>
                            </div>
                        </div>

                        <WhatsAppStatusButton isCollapsed={isCollapsed} />
                        <a
                            href={`/${lang}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex items-center justify-center w-full px-4 py-2.5 mb-2 text-sm font-bold text-emerald-700 hover:text-white hover:bg-emerald-600 rounded-xl transition-all border border-emerald-200 bg-emerald-50"
                        >
                            <ExternalLink className="w-4 h-4 mr-2" />
                            Voir le site
                        </a>
                    </>
                )}

                <button
                    onClick={handleLogout}
                    className={`flex items-center justify-center w-full py-2.5 text-sm font-bold text-slate-600 hover:text-red-600 hover:bg-red-50 rounded-xl transition-all border border-slate-200 bg-white ${isCollapsed ? 'px-0' : 'px-4'}`}
                    title={isCollapsed ? "Déconnexion" : undefined}
                >
                    <LogOut className={`w-4 h-4 ${isCollapsed ? '' : 'mr-2'}`} />
                    {!isCollapsed && "Déconnexion"}
                </button>
            </div>
        </div>
    )

    return (
        <div className="min-h-screen bg-[#F8FAFC]">
            <WhatsAppAvailabilityPopup />
            {/* Overlay mobile */}
            {sidebarOpen && (
                <div
                    className="fixed inset-0 bg-black/40 z-40 md:hidden"
                    onClick={() => setSidebarOpen(false)}
                />
            )}

            {/* Sidebar desktop (fixe) */}
            {!pathname?.endsWith('/admin/pos') && (
                <aside className={`hidden md:flex fixed inset-y-0 left-0 bg-white border-r border-slate-200/60 shadow-sm z-50 flex-col transition-all duration-300 ${sidebarCollapsed ? 'w-20' : 'w-64 lg:w-72'}`}>
                    {renderSidebarContent(sidebarCollapsed)}
                </aside>
            )}

            {/* Sidebar mobile (drawer) */}
            <aside
                role="dialog"
                aria-modal="true"
                aria-label="Menu d'administration"
                className={`md:hidden fixed inset-y-0 left-0 w-72 bg-white border-r border-slate-200/60 shadow-xl z-50 flex flex-col transition-transform duration-300 ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'}`}
            >
                {renderSidebarContent(false)}
            </aside>

            {/* Main Content */}
            <div className={`transition-all duration-300 ${pathname?.endsWith('/admin/pos') ? 'pl-0' : sidebarCollapsed ? 'md:pl-20' : 'md:pl-64 lg:pl-72'}`}>
                {/* Topbar mobile */}
                {!pathname?.endsWith('/admin/pos') && (
                    <div className="md:hidden sticky top-0 z-30 flex flex-col gap-2 px-4 py-3 bg-white border-b border-slate-200 shadow-sm">
                        <div className="flex items-center justify-between">
                            <button
                                onClick={() => setSidebarOpen(true)}
                                aria-label="Ouvrir le menu"
                                className="p-2 rounded-xl text-slate-600 hover:bg-slate-100 transition-colors"
                            >
                                <Menu className="w-5 h-5" />
                            </button>
                            <div className="flex items-center gap-2">
                                <div className="w-7 h-7 bg-black rounded-lg flex items-center justify-center">
                                    <span className="text-white text-sm font-black italic">T</span>
                                </div>
                                <span className="text-base font-black text-slate-900">Tekno Store<span className="text-blue-600">.</span></span>
                            </div>
                            <div className="flex items-center gap-2">
                                <WhatsAppStatusButton isCollapsed={true} />
                                <LanguageSwitcher />
                                <OrderNotifications />
                            </div>
                        </div>
                        <GlobalImeiSearch />
                    </div>
                )}

                {/* Topbar desktop avec Recherche Globale IMEI */}
                {!pathname?.endsWith('/admin/pos') && (
                    <header className="hidden md:flex sticky top-0 z-30 items-center justify-between px-8 py-3.5 bg-white/90 backdrop-blur-md border-b border-slate-200/80 shadow-xs">
                        <div className="flex-1 max-w-xl">
                            <GlobalImeiSearch />
                        </div>
                        <div className="flex items-center gap-3">
                            <WhatsAppStatusButton isCollapsed={false} />
                            <LanguageSwitcher />
                            <OrderNotifications />
                            <a
                                href={`/${lang}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl transition"
                            >
                                <ExternalLink className="w-3.5 h-3.5" />
                                Boutique
                            </a>
                        </div>
                    </header>
                )}

                <main className={pathname?.endsWith('/admin/pos') ? "w-full h-screen" : "p-4 md:p-8 lg:p-10 w-full min-h-screen"}>
                    {children}
                </main>
            </div>
        </div>
    )
}
