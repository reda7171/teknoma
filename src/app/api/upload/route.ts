import { writeFile, mkdir } from 'fs/promises'
import { NextRequest, NextResponse } from 'next/server'
import path from 'path'
import { verifyAdmin } from '@/lib/actions/auth'
import { prisma } from '@/lib/prisma'
import { rateLimit, getIpIdentifier } from '@/lib/rate-limit'
import { sanitizeFilename } from '@/lib/security'
import { resolveUploadsDir } from '@/lib/uploads-path'
import { createHash } from 'crypto'
import sharp from 'sharp'

// Liste blanche des types MIME autorisés
const ALLOWED_MIME_TYPES = [
    'image/jpeg',
    'image/jpg',
    'image/png',
    'image/webp',
    'image/gif',
    'video/mp4',
    'video/webm'
]

// Extensions autorisées
const ALLOWED_EXTENSIONS = ['.jpg', '.jpeg', '.png', '.webp', '.gif', '.jfif', '.mp4', '.webm']

// Taille max : 50MB pour supporter les vidéos
const MAX_FILE_SIZE = 50 * 1024 * 1024

export async function POST(request: NextRequest) {
    try {
        // OWASP A01: Broken Access Control - Vérifier authentification admin
        try {
            await verifyAdmin()
        } catch {
            return NextResponse.json(
                { error: 'Unauthorized' },
                { status: 401 }
            )
        }

        // OWASP A04: Rate Limiting (autorise l'upload multiple de photos produit)
        const ip = await getIpIdentifier()
        const limiter = await rateLimit(`upload_${ip}`, { limit: 30, windowMs: 60000 })

        if (!limiter.success) {
            return NextResponse.json(
                { error: 'Too many upload requests. Please try again later.' },
                { status: 429 }
            )
        }

        const formData = await request.formData()
        const file = (formData as any).get('file') as File

        if (!file) {
            return NextResponse.json({ error: 'No file provided' }, { status: 400 })
        }

        // OWASP A03: Injection - Validation stricte du type MIME
        if (!ALLOWED_MIME_TYPES.includes(file.type)) {
            console.error('[UPLOAD] Invalid MIME type:', file.type)
            return NextResponse.json(
                { error: `Invalid file type: ${file.type}. Allowed: ${ALLOWED_MIME_TYPES.join(', ')}` },
                { status: 400 }
            )
        }

        // Vérifier l'extension du fichier
        const fileExtension = path.extname(file.name).toLowerCase()
        if (!ALLOWED_EXTENSIONS.includes(fileExtension)) {
            console.error('[UPLOAD] Invalid extension:', fileExtension)
            return NextResponse.json(
                { error: `Invalid file extension: ${fileExtension}. Allowed: ${ALLOWED_EXTENSIONS.join(', ')}` },
                { status: 400 }
            )
        }

        // Vérifier la taille
        if (file.size > MAX_FILE_SIZE) {
            console.error('[UPLOAD] File too large:', file.size)
            return NextResponse.json(
                { error: `File size (${(file.size / (1024 * 1024)).toFixed(2)}MB) must be less than ${MAX_FILE_SIZE / (1024 * 1024)}MB` },
                { status: 400 }
            )
        }

        const bytes = await file.arrayBuffer()
        const buffer = Buffer.from(bytes)

        // OWASP A08: Vérifier les magic bytes (signature du fichier)
        const magicBytes = buffer.slice(0, 4).toString('hex')
        const validSignatures: Record<string, string[]> = {
            'image/jpeg': ['ffd8ff'],
            'image/png': ['89504e47'],
            'image/gif': ['47494638'],
            'image/webp': ['52494646']
        }

        const isVideo = file.type.startsWith('video/')
        const expectedSignatures = validSignatures[file.type]
        if (!isVideo && expectedSignatures && !expectedSignatures.some(sig => magicBytes.startsWith(sig))) {
            console.error('[UPLOAD] Magic bytes mismatch for', file.type, ':', magicBytes)
            return NextResponse.json(
                { error: 'File content does not match declared type (Magic Bytes Mismatch)' },
                { status: 400 }
            )
        }

        // --- OPTIMISATION SHARP ---
        // Conserver la transparence pour PNG/WebP/GIF, sinon convertir en JPEG pour les livres/marketing
        let processedBuffer: Buffer
        let targetExtension = '.jpg'

        if (file.type === 'image/png') {
            targetExtension = '.png'
        } else if (file.type === 'image/webp') {
            targetExtension = '.webp'
        } else if (file.type === 'image/gif') {
            targetExtension = '.gif'
        }

        if (isVideo) {
            processedBuffer = buffer
            targetExtension = fileExtension
        } else {
            try {
                let sharpInstance = sharp(buffer)
                if (targetExtension === '.png') {
                    processedBuffer = await sharpInstance
                        .png({ compressionLevel: 8 })
                        .resize(1200, 1600, { fit: 'inside', withoutEnlargement: true })
                        .toBuffer()
                } else if (targetExtension === '.webp') {
                    processedBuffer = await sharpInstance
                        .webp({ quality: 85 })
                        .resize(1200, 1600, { fit: 'inside', withoutEnlargement: true })
                        .toBuffer()
                } else if (targetExtension === '.gif') {
                    // Pour les GIF, on ne redimensionne pas pour garder l'animation intacte
                    processedBuffer = await sharpInstance.toBuffer()
                } else {
                    processedBuffer = await sharpInstance
                        .jpeg({ quality: 85, mozjpeg: true })
                        .resize(1200, 1600, { fit: 'inside', withoutEnlargement: true })
                        .toBuffer()
                }
            } catch (sharpError) {
                console.error('[UPLOAD] Sharp processing failed:', sharpError)
                processedBuffer = buffer
                targetExtension = fileExtension
            }
        }

        // OWASP A03: Sanitize filename pour éviter path traversal
        const baseName = path.basename(file.name, fileExtension)
        const sanitizedName = sanitizeFilename(baseName)

        // Gestion spécifique Marketing
        const isMarketing = (formData as any).get('type') === 'marketing'
        const marketingType = (formData as any).get('marketingType') as string || 'CREATIVE'
        const customName = (formData as any).get('customName') as string

        // Générer un hash unique pour éviter les collisions
        const hash = createHash('sha256')
            .update(processedBuffer)
            .update(Date.now().toString())
            .digest('hex')
            .substring(0, 16)

        // Nom du fichier
        let fileName = `${hash}-${sanitizedName}${targetExtension}`
        if (isMarketing) {
            const prefix = marketingType === 'PACK' ? 'pack_' : marketingType === 'DESCRIPTION' ? 'desc_' : 'creative_'
            const finalName = customName ? sanitizeFilename(customName) : sanitizedName
            fileName = `${prefix}${hash}_${finalName}${targetExtension}`
        }

        // Créer le répertoire persistant (hors .next/standalone) s'il n'existe pas
        const uploadDir = resolveUploadsDir('books')
        await mkdir(uploadDir, { recursive: true })

        // Vérifier que le chemin final est bien dans le répertoire autorisé (anti path traversal)
        const filePath = path.join(uploadDir, fileName)
        const normalizedPath = path.normalize(filePath)

        if (!normalizedPath.startsWith(uploadDir)) {
            return NextResponse.json(
                { error: 'Invalid file path' },
                { status: 400 }
            )
        }

        // Sauvegarder le fichier optimisé
        await writeFile(normalizedPath, processedBuffer)

        // Retourner l'URL publique
        const url = `/uploads/books/${fileName}`

        // Si c'est du marketing, on enregistre en base
        if (isMarketing) {
            try {
                await prisma.marketingAsset.create({
                    data: {
                        name: fileName,
                        url: url,
                        type: marketingType,
                    }
                })
            } catch (dbError) {
                console.error('[UPLOAD] DB sync failed:', dbError)
                // On continue quand même car le fichier est écrit
            }
        }

        return NextResponse.json({ success: true, url })
    } catch (error: any) {
        console.error('[UPLOAD ERROR]', error.message)

        // Ne pas exposer les détails de l'erreur en production
        return NextResponse.json(
            { error: 'Upload failed' },
            { status: 500 }
        )
    }
}
