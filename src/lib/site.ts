// URL pública del sitio: base para metadataBase (OpenGraph/Twitter), el
// sitemap y robots. En despliegues reales el entorno define
// NEXT_PUBLIC_SITE_URL; el fallback es el dev server local. La referencia a
// process.env.NEXT_PUBLIC_* queda literal para que Next.js la inline en el
// bundle del navegador.
export const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000'

export const SITE_NAME = 'gusblog'

export const SITE_DESCRIPTION =
  'A quiet corner of the internet where writers share essays, field notes and small wonders.'

// Construye una URL absoluta a partir de una ruta relativa de la app
// (p. ej. '/post/foo' → 'https://…/post/foo'). Acepta también URLs ya
// absolutas (las devuelve tal cual) para portadas servidas desde otro origen.
export function absoluteUrl (path: string): string {
  if (/^https?:\/\//.test(path)) return path
  const base = SITE_URL.replace(/\/$/, '')
  const suffix = path.startsWith('/') ? path : `/${path}`
  return `${base}${suffix}`
}
