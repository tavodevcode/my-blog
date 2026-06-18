import type { Metadata } from 'next'

import { getPathname } from '@/i18n/navigation'
import { routing } from '@/i18n/routing'

// Construye el bloque `alternates` de Metadata para una ruta dada (feature 57):
// canonical localizado del locale activo + hreflang (languages) es/en, usando
// getPathname de next-intl para prefijar el locale (sin hardcodear '/es'/'/en').
// El href es el path LÓGICO sin prefijo (p. ej. '/post/foo'); next-intl añade el
// prefijo de cada locale. metadataBase (en el [locale]/layout) absolutiza estos
// paths relativos. Pensado para reutilizarse en todas las rutas con metadata.
export function localizedAlternates (locale: string, href: string): NonNullable<Metadata['alternates']> {
  const languages = Object.fromEntries(
    routing.locales.map((l) => [l, getPathname({ locale: l, href })])
  )
  return {
    canonical: getPathname({ locale, href }),
    languages,
  }
}
