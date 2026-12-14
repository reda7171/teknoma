'use client'

import { normalizeImage } from '@/lib/utils'
import Image from 'next/image'
import { useState } from 'react'

interface ImageWithFallbackProps {
    src?: string | null
    alt: string
    className?: string
    fallback?: string
    priority?: boolean
    sizes?: string
    quality?: number
}

/**
 * Composant client pour afficher une image avec fallback et skeleton loading.
 * Utilisé pour Next.js Image avec compression WebP/AVIF et respect du CLS (0).
 */
export default function ImageWithFallback({
    src,
    alt,
    className = 'w-full h-full object-cover',
    fallback = '/book-placeholder.png',
    priority = false,
    sizes = '(max-width: 768px) 33vw, (max-width: 1200px) 20vw, 15vw',
    quality = 75,
}: ImageWithFallbackProps) {
    const resolvedSrc = normalizeImage(src || '') || fallback;
    const [imgSrc, setImgSrc] = useState(resolvedSrc);

    return (
        <Image
            src={imgSrc}
            alt={alt || "Image"}
            fill
            sizes={sizes}
            quality={quality}
            className={className}
            priority={priority}
            onError={() => {
                if (imgSrc !== fallback) setImgSrc(fallback);
            }}
        />
    )
}

