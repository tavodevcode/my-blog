import type { MetadataRoute } from 'next'

import { absoluteUrl } from '@/lib/site'

// robots.txt (feature 28): allow general para el contenido público; las rutas
// con datos del usuario (editor, biblioteca, dashboard, ajustes) van en
// disallow porque no aportan valor de indexación y exigen sesión. Apunta al
// sitemap absoluto.
export default function robots (): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: '*',
      allow: '/',
      disallow: ['/write', '/library', '/dashboard', '/settings'],
    },
    sitemap: absoluteUrl('/sitemap.xml'),
  }
}
