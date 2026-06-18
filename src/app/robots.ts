import type { MetadataRoute } from 'next'

import { absoluteUrl } from '@/lib/site'

// robots.txt (feature 28): allow general para el contenido público; las rutas
// con datos del usuario (editor, biblioteca, dashboard, ajustes) van en
// disallow porque no aportan valor de indexación y exigen sesión. Apunta al
// sitemap absoluto.
//
// i18n (feature 57): con prefijo de locale (/es, /en) las rutas privadas llegan
// como /es/write, /en/dashboard… El patrón /*/write cubre cualquier locale (y se
// mantiene el path sin prefijo por si alguna URL legacy lo usa).
export default function robots (): MetadataRoute.Robots {
  const privatePaths = ['/write', '/library', '/dashboard', '/settings']
  const disallow = privatePaths.flatMap((path) => [path, `/*${path}`])
  return {
    rules: {
      userAgent: '*',
      allow: '/',
      disallow,
    },
    sitemap: absoluteUrl('/sitemap.xml'),
  }
}
