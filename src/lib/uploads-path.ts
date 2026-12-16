import path from 'path'

/**
 * Résout la racine du dossier public persistant même en exécution Next.js standalone
 * (évite de stocker les uploads dans .next/standalone/public qui est écrasé à chaque build).
 */
export function resolvePublicDir(): string {
  const cwd = process.cwd()
  if (
    path.basename(cwd) === 'standalone' &&
    path.basename(path.dirname(cwd)) === '.next'
  ) {
    return path.resolve(cwd, '..', '..', 'public')
  }
  return path.join(cwd, 'public')
}

export function resolveUploadsDir(...segments: string[]): string {
  return path.join(resolvePublicDir(), 'uploads', ...segments)
}

export function resolvePublicFile(relativePath: string): string {
  return path.join(resolvePublicDir(), relativePath.replace(/^\/+/, ''))
}
