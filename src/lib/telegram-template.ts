// Retirer la formule des anciens modèles avant d'insérer les données client.
export function cleanTelegramTemplate(template?: string | null) {
    return template
        ?.replace(/\bbonne\s+lecture\s+et\s+n'hésitez/giu, "N'hésitez")
        .replace(/[ \t]+et\s+bonne\s+lecture\b/giu, '')
        .replace(/[ \t]*\bbonne\s+lecture\b[ \t]*[!.]*[ \t]*(?:📚|📖)?[ \t]*/giu, ' ')
        .replace(/^[ \t]+$/gm, '')
        .trim()
}
