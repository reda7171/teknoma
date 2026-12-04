'use client'

import { useState, useRef } from 'react'
import { Upload, Plus, X, Star, ChevronLeft, ChevronRight, Loader2, ImageIcon, AlertCircle } from 'lucide-react'
import { normalizeImage } from '@/lib/utils'
import { parseImages, serializeImages } from '@/lib/utils/image'

type ProductImagesManagerProps = {
    value: string
    onChange: (serializedValue: string) => void
    productTitle?: string
    onOpenMediaLibrary?: () => void
    maxImages?: number
}

const ALLOWED_TYPES = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'image/gif']
const MAX_IMAGE_SIZE = 5 * 1024 * 1024

export default function ProductImagesManager({
    value,
    onChange,
    productTitle,
    onOpenMediaLibrary,
    maxImages = 10,
}: ProductImagesManagerProps) {
    const images = parseImages(value)
    const [urlInput, setUrlInput] = useState('')
    const [uploading, setUploading] = useState(false)
    const [uploadProgress, setUploadProgress] = useState<{ done: number; total: number } | null>(null)
    const [isDragging, setIsDragging] = useState(false)
    const [localError, setLocalError] = useState<string | null>(null)
    const fileInputRef = useRef<HTMLInputElement>(null)

    const updateList = (nextImages: string[]) => {
        onChange(serializeImages(nextImages))
    }

    const uploadFiles = async (fileList: FileList | null) => {
        if (!fileList || fileList.length === 0) return
        setLocalError(null)

        const files = Array.from(fileList)
        const remainingSlots = maxImages - images.length
        if (remainingSlots <= 0) {
            setLocalError(`Limite atteinte (${maxImages} images maximum par produit).`)
            return
        }

        const validFiles: File[] = []
        for (const file of files.slice(0, remainingSlots)) {
            if (!ALLOWED_TYPES.includes(file.type)) {
                setLocalError(`Format non supporté pour "${file.name}" (JPG, PNG, WEBP, GIF uniquement).`)
                continue
            }
            if (file.size > MAX_IMAGE_SIZE) {
                setLocalError(`"${file.name}" dépasse la taille maximale de 5 Mo.`)
                continue
            }
            validFiles.push(file)
        }

        if (files.length > remainingSlots) {
            setLocalError(`Seules ${remainingSlots} image(s) supplémentaire(s) peuvent être ajoutées (max ${maxImages}).`)
        }

        if (validFiles.length === 0) return

        setUploading(true)
        setUploadProgress({ done: 0, total: validFiles.length })
        const uploadedUrls: string[] = []

        try {
            for (let i = 0; i < validFiles.length; i++) {
                const fd = new FormData()
                fd.append('file', validFiles[i])

                const res = await fetch('/api/upload', { method: 'POST', body: fd })
                if (!res.ok) {
                    const errData = await res.json().catch(() => ({}))
                    throw new Error(errData.error || `Échec d'upload pour ${validFiles[i].name}`)
                }
                const data = await res.json()
                if (data?.url) {
                    uploadedUrls.push(data.url)
                }
                setUploadProgress({ done: i + 1, total: validFiles.length })
            }

            if (uploadedUrls.length > 0) {
                updateList([...images, ...uploadedUrls])
            }
        } catch (err: any) {
            setLocalError(err?.message || "Erreur lors de l'upload des images.")
            if (uploadedUrls.length > 0) {
                updateList([...images, ...uploadedUrls])
            }
        } finally {
            setUploading(false)
            setUploadProgress(null)
            if (fileInputRef.current) fileInputRef.current.value = ''
        }
    }

    const handleAddUrl = () => {
        setLocalError(null)
        const trimmed = urlInput.trim()
        if (!trimmed) return
        if (images.length >= maxImages) {
            setLocalError(`Limite atteinte (${maxImages} images maximum).`)
            return
        }
        if (!trimmed.startsWith('http://') && !trimmed.startsWith('https://') && !trimmed.startsWith('/')) {
            setLocalError("L'URL doit commencer par http://, https:// ou /")
            return
        }
        if (images.includes(trimmed)) {
            setLocalError('Cette image est déjà présente dans la galerie.')
            return
        }
        updateList([...images, trimmed])
        setUrlInput('')
    }

    const handleRemove = (index: number) => {
        const next = [...images]
        next.splice(index, 1)
        updateList(next)
    }

    const handleMove = (index: number, direction: -1 | 1) => {
        const targetIndex = index + direction
        if (targetIndex < 0 || targetIndex >= images.length) return
        const next = [...images]
        const [item] = next.splice(index, 1)
        next.splice(targetIndex, 0, item)
        updateList(next)
    }

    const handleSetPrimary = (index: number) => {
        if (index === 0) return
        const next = [...images]
        const [item] = next.splice(index, 1)
        next.unshift(item)
        updateList(next)
    }

    return (
        <div className="space-y-4">
            {/* Champ caché synchronisé pour la soumission du formulaire */}
            <input type="hidden" name="image" value={value} />

            {/* En-tête compteur + bouton médiathèque */}
            <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-semibold text-gray-500">
                    {images.length} / {maxImages} image{images.length > 1 ? 's' : ''} — La 1re image est l&apos;image principale du catalogue
                </span>
                {onOpenMediaLibrary && (
                    <button
                        type="button"
                        onClick={onOpenMediaLibrary}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-blue-200 bg-blue-50 px-3 py-1.5 text-xs font-semibold text-[#1976D2] hover:bg-blue-100 transition-colors"
                    >
                        <ImageIcon className="h-3.5 w-3.5" />
                        Ajouter depuis la Médiathèque
                    </button>
                )}
            </div>

            {/* Alerte erreur personnalisée */}
            {localError && (
                <div role="alert" className="flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
                    <AlertCircle className="h-4 w-4 shrink-0" />
                    <span className="flex-1">{localError}</span>
                    <button type="button" onClick={() => setLocalError(null)} aria-label="Fermer l'alerte" className="text-red-500 hover:text-red-700">
                        <X className="h-3.5 w-3.5" />
                    </button>
                </div>
            )}

            {/* Grille des images existantes */}
            {images.length > 0 && (
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                    {images.map((imgUrl, idx) => (
                        <div
                            key={`${imgUrl}-${idx}`}
                            className={`group relative flex flex-col overflow-hidden rounded-xl border bg-white shadow-xs transition-all ${
                                idx === 0 ? 'border-[#1976D2] ring-2 ring-[#1976D2]/20' : 'border-gray-200'
                            }`}
                        >
                            <div className="relative aspect-square bg-gray-50">
                                {/* eslint-disable-next-line @next/next/no-img-element */}
                                <img
                                    src={normalizeImage(imgUrl)}
                                    alt={productTitle ? `${productTitle} - ${idx + 1}` : `Image ${idx + 1}`}
                                    className="h-full w-full object-contain p-2"
                                    onError={(e) => { (e.target as HTMLImageElement).src = '/book-placeholder.png' }}
                                />

                                {/* Badge Principale / Numéro */}
                                {idx === 0 ? (
                                    <span className="absolute top-2 left-2 inline-flex items-center gap-1 rounded-full bg-[#1976D2] px-2 py-0.5 text-[10px] font-bold text-white shadow-xs">
                                        <Star className="h-2.5 w-2.5 fill-current" />
                                        Principale
                                    </span>
                                ) : (
                                    <span className="absolute top-2 left-2 rounded-full bg-black/65 px-2 py-0.5 text-[10px] font-bold text-white">
                                        #{idx + 1}
                                    </span>
                                )}

                                {/* Bouton supprimer */}
                                <button
                                    type="button"
                                    onClick={() => handleRemove(idx)}
                                    aria-label={`Supprimer l'image ${idx + 1}`}
                                    title="Supprimer cette image"
                                    className="absolute top-2 right-2 flex h-7 w-7 items-center justify-center rounded-full bg-red-600 text-white shadow-sm opacity-90 hover:bg-red-700 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity"
                                >
                                    <X className="h-3.5 w-3.5" />
                                </button>
                            </div>

                            {/* Barre d'actions de tri */}
                            <div className="flex items-center justify-between gap-1 border-t border-gray-100 bg-gray-50 px-2 py-1.5">
                                <div className="flex items-center gap-1">
                                    <button
                                        type="button"
                                        onClick={() => handleMove(idx, -1)}
                                        disabled={idx === 0}
                                        aria-label="Déplacer à gauche"
                                        title="Déplacer vers la gauche"
                                        className="rounded p-1 text-gray-600 hover:bg-gray-200 disabled:opacity-30"
                                    >
                                        <ChevronLeft className="h-3.5 w-3.5" />
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => handleMove(idx, 1)}
                                        disabled={idx === images.length - 1}
                                        aria-label="Déplacer à droite"
                                        title="Déplacer vers la droite"
                                        className="rounded p-1 text-gray-600 hover:bg-gray-200 disabled:opacity-30"
                                    >
                                        <ChevronRight className="h-3.5 w-3.5" />
                                    </button>
                                </div>
                                {idx > 0 && (
                                    <button
                                        type="button"
                                        onClick={() => handleSetPrimary(idx)}
                                        className="rounded bg-blue-50 px-2 py-0.5 text-[10px] font-bold text-[#1976D2] hover:bg-blue-100 transition-colors"
                                    >
                                        Principale
                                    </button>
                                )}
                            </div>
                        </div>
                    ))}
                </div>
            )}

            {/* Zone d'upload multiple */}
            {images.length < maxImages && (
                <div
                    onDragOver={(e) => { e.preventDefault(); setIsDragging(true) }}
                    onDragLeave={() => setIsDragging(false)}
                    onDrop={(e) => {
                        e.preventDefault()
                        setIsDragging(false)
                        uploadFiles(e.dataTransfer.files)
                    }}
                    onClick={() => !uploading && fileInputRef.current?.click()}
                    className={`flex flex-col items-center justify-center rounded-xl border-2 border-dashed p-6 text-center transition-colors ${
                        uploading
                            ? 'cursor-wait border-blue-300 bg-blue-50/40'
                            : isDragging
                                ? 'cursor-pointer border-[#1976D2] bg-blue-50'
                                : 'cursor-pointer border-gray-300 bg-gray-50 hover:border-[#1976D2] hover:bg-gray-100'
                    }`}
                >
                    {uploading ? (
                        <>
                            <Loader2 className="h-7 w-7 animate-spin text-[#1976D2] mb-2" />
                            <p className="text-sm font-semibold text-[#1976D2]">
                                Upload en cours... {uploadProgress ? `(${uploadProgress.done}/${uploadProgress.total})` : ''}
                            </p>
                        </>
                    ) : (
                        <>
                            <Upload className="h-7 w-7 text-gray-500 mb-2" />
                            <p className="text-sm text-gray-700">
                                <span className="font-semibold text-[#1976D2]">Cliquez pour ajouter plusieurs images</span> ou glissez-déposez
                            </p>
                            <p className="mt-1 text-xs text-gray-500">
                                Sélection multiple autorisée · JPG, PNG, WEBP, GIF (max 5 Mo / image)
                            </p>
                        </>
                    )}
                    <input
                        ref={fileInputRef}
                        type="file"
                        multiple
                        accept="image/jpeg,image/jpg,image/png,image/webp,image/gif"
                        className="hidden"
                        onChange={(e) => uploadFiles(e.target.files)}
                    />
                </div>
            )}

            {/* Ajout manuel par URL */}
            {images.length < maxImages && (
                <div className="flex flex-col sm:flex-row gap-2">
                    <input
                        type="text"
                        value={urlInput}
                        onChange={(e) => setUrlInput(e.target.value)}
                        onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                                e.preventDefault()
                                handleAddUrl()
                            }
                        }}
                        placeholder="Ajouter une image par URL (https://... ou /uploads/books/...)"
                        className="flex-1 rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-transparent focus:ring-2 focus:ring-[#1976D2]"
                    />
                    <button
                        type="button"
                        onClick={handleAddUrl}
                        disabled={!urlInput.trim()}
                        className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#1976D2] px-4 py-2 text-xs font-bold text-white hover:bg-[#1565c0] disabled:opacity-40 transition-colors"
                    >
                        <Plus className="h-4 w-4" />
                        Ajouter URL
                    </button>
                </div>
            )}
        </div>
    )
}
