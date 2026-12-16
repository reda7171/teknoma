import { NextRequest, NextResponse } from 'next/server'
import { join } from 'path'
import { readFile } from 'fs/promises'
import { existsSync } from 'fs'
import { resolvePublicDir, resolveUploadsDir } from '@/lib/uploads-path'

// Headers CORS pour permettre à Instagram/Facebook de télécharger les images
const CORS_HEADERS = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, HEAD, OPTIONS',
    'Access-Control-Allow-Headers': '*',
    'Cache-Control': 'public, max-age=31536000, immutable',
    'X-Robots-Tag': 'noindex',
}

export async function OPTIONS() {
    return new NextResponse(null, { status: 204, headers: CORS_HEADERS })
}

// Handle HEAD requests: return headers without body, useful for social platforms validation
export async function HEAD(req: NextRequest, { params }: { params: Promise<{ path: string[] }> | { path: string[] } }) {
    const resolved = await Promise.resolve(params)
    const pathArray = resolved.path || []
    if (pathArray.some(segment => segment.includes('..'))) {
        return new NextResponse('Forbidden', { status: 403 })
    }
    const filePath = resolveUploadsDir(...pathArray)
    if (!existsSync(filePath)) {
        return new NextResponse('Not found', { status: 404 })
    }
    // Determine content type similar to GET
    let contentType = 'application/octet-stream'
    const ext = filePath.split('.').pop()?.toLowerCase()
    if (ext === 'jpg' || ext === 'jpeg') contentType = 'image/jpeg'
    else if (ext === 'png') contentType = 'image/png'
    else if (ext === 'gif') contentType = 'image/gif'
    else if (ext === 'webp') contentType = 'image/webp'
    return new NextResponse(null, {
        headers: {
            'Content-Type': contentType,
            ...CORS_HEADERS,
        },
        status: 200,
    })
}

export async function GET(req: NextRequest, { params }: { params: Promise<{ path: string[] }> | { path: string[] } }) {
    const resolved = await Promise.resolve(params)
    const pathArray = resolved.path || []
    
    // Sécurité: Empêcher de remonter dans les dossiers (Path Traversal)
    if (pathArray.some(segment => segment.includes('..'))) {
        return new NextResponse('Forbidden', { status: 403 })
    }

    const filePath = resolveUploadsDir(...pathArray)
    
    if (!existsSync(filePath)) {
        const placeholderPath = join(resolvePublicDir(), 'book-placeholder.png')
        if (existsSync(placeholderPath)) {
            const buf = await readFile(placeholderPath)
            return new NextResponse(buf, {
                headers: { 'Content-Type': 'image/png', ...CORS_HEADERS }
            })
        }
        return new NextResponse('Not found', { status: 404 })
    }
    
    try {
        const fileBuffer = await readFile(filePath)
        
        // Déterminer le content-type
        let contentType = 'application/octet-stream'
        const ext = filePath.split('.').pop()?.toLowerCase()
        if (ext === 'jpg' || ext === 'jpeg') contentType = 'image/jpeg'
        else if (ext === 'png') contentType = 'image/png'
        else if (ext === 'gif') contentType = 'image/gif'
        else if (ext === 'webp') contentType = 'image/webp'
        
        return new NextResponse(fileBuffer, {
            headers: {
                'Content-Type': contentType,
                ...CORS_HEADERS,
            }
        })
    } catch (e) {
        return new NextResponse('Internal error', { status: 500 })
    }
}
