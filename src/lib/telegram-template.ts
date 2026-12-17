// Retirer les formules et icônes de livre des anciens modèles avant d'insérer les données client.
export function cleanTelegramTemplate(template?: string | null) {
    return template
        ?.replace(/\bbonne\s+lecture\s+et\s+n'hésitez/giu, "N'hésitez")
        .replace(/[ \t]+et\s+bonne\s+lecture\b/giu, '')
        .replace(/[ \t]*\bbonne\s+lecture\b[ \t]*[!.]*[ \t]*(?:📚|📖)?[ \t]*/giu, ' ')
        .replace(/[ \t]*(?:📚|📖|📕|📗|📘|📙|📓|📔|📒)[ \t]*/gu, ' ')
        .replace(/[ \t]+([!?.:,;])/g, '$1')
        .replace(/[ \t]{2,}/g, ' ')
        .replace(/^[ \t]+|[ \t]+$/gm, '')
        .trim()
}
