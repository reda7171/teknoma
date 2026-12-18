// Correspondance entre les identifiants de menus de l'onglet « Rôles & Permissions »
// (/admin/users) et les routes admin qu'ils ouvrent.
export const PERMISSION_ROUTES: Record<string, string[]> = {
    dashboard: ['/admin', '/admin/sliders', '/admin/planning'],
    posts: ['/admin/posts', '/admin/comments'],
    books: ['/admin/products', '/admin/brands', '/admin/jumia-products', '/admin/warehouses', '/admin/inventory'],
    'digital-products': [],
    authors: [],
    packs: ['/admin/packs'],
    orders: [
        '/admin/orders', '/admin/abandoned-carts', '/admin/jumia-orders', '/admin/jumia-consignment',
        '/admin/call-center', '/admin/follow-up', '/admin/reservations', '/admin/supplier-order',
    ],
    pos: ['/admin/pos'],
    customers: ['/admin/customers', '/admin/suppliers'],
    reports: ['/admin/reports'],
    reviews: ['/admin/reviews'],
    coupons: ['/admin/coupons'],
    affiliates: ['/admin/affiliates'],
    analytics: ['/admin/analytics', '/admin/traffic'],
    finance: ['/admin/finance', '/admin/cashflow'],
    config: ['/admin/settings', '/admin/menus', '/admin/config', '/admin/translations'],
}

// Rôles dont l'accès est déjà géré par une règle codée en dur dans le layout admin.
export const ROLES_WITH_FIXED_ACCESS = ['ADMIN', 'CONFIRMATOR', 'SELLER', 'TEST']

/** Retire le préfixe de langue : /fr/admin/products -> /admin/products */
function stripLocale(path: string): string {
    return path.replace(/^\/(fr|en|ar)(?=\/)/, '')
}

/** Vrai si `path` est ouvert par l'une des permissions `allowed`. */
export function isAdminPathAllowed(path: string, allowed: string[]): boolean {
    const p = stripLocale(path)
    if (p === '/admin/login') return true
    return allowed.some(id =>
        (PERMISSION_ROUTES[id] || []).some(route =>
            route === '/admin' ? p === '/admin' : p === route || p.startsWith(route + '/')
        )
    )
}

/** Première route admin accessible, pour rediriger après connexion. */
export function firstAllowedAdminPath(allowed: string[]): string | null {
    for (const id of allowed) {
        const routes = PERMISSION_ROUTES[id]
        if (routes && routes.length > 0) return routes[0]
    }
    return null
}
