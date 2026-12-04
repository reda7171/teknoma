export function parseImages(image: string | null | undefined): string[] {
    if (!image) return []
    const trimmed = image.trim()
    if (!trimmed) return []
    try {
        const parsed = JSON.parse(trimmed)
        if (Array.isArray(parsed)) {
            return parsed.filter((u): u is string => typeof u === 'string' && u.trim().length > 0).map(u => u.trim())
        }
        return [trimmed]
    } catch {
        return [trimmed]
    }
}

export function serializeImages(images: string[]): string {
    const clean = Array.from(new Set(images.map(u => u.trim()).filter(Boolean)))
    if (clean.length === 0) return ''
    if (clean.length === 1) return clean[0]
    return JSON.stringify(clean)
}

export function getPrimaryImage(image: string | null | undefined): string {
    const images = parseImages(image)
    return images.length > 0 ? images[0] : '/images/placeholder.jpg'
}
