import createNextIntlPlugin from 'next-intl/plugin'

import type { NextConfig } from 'next'

// Host de Supabase Storage para next/image (feature 42): los covers subidos al
// bucket 'covers' se sirven como URL pública /storage/v1/object/public/covers/…
// y next/image los rechaza si su host no está en remotePatterns.
//
// Local: 127.0.0.1:54321 (el stack de `supabase start`). Producción: se deriva
// del host de NEXT_PUBLIC_SUPABASE_URL si está definido (p. ej. *.supabase.co),
// así el mismo build funciona contra cualquier proyecto sin hardcodear el ref.
const SUPABASE_STORAGE_PATH = '/storage/v1/object/public/**'

const LOCAL_HOSTS = ['127.0.0.1', 'localhost']

// Host de NEXT_PUBLIC_SUPABASE_URL, o undefined si no está definido / es inválido.
function supabaseHost (): string | undefined {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  if (url === undefined || url === '') return undefined
  try {
    return new URL(url).hostname
  } catch {
    return undefined
  }
}

function supabaseRemotePatterns (): NonNullable<NextConfig['images']>['remotePatterns'] {
  const patterns: NonNullable<NextConfig['images']>['remotePatterns'] = [
    {
      protocol: 'http',
      hostname: '127.0.0.1',
      port: '54321',
      pathname: SUPABASE_STORAGE_PATH,
    },
  ]

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  if (url !== undefined && url !== '') {
    try {
      const { hostname, protocol } = new URL(url)
      // Solo añadimos el host de prod si no es el local (ya cubierto arriba).
      if (!LOCAL_HOSTS.includes(hostname)) {
        patterns.push({
          protocol: protocol === 'http:' ? 'http' : 'https',
          hostname,
          pathname: SUPABASE_STORAGE_PATH,
        })
      }
    } catch {
      // URL inválida en el entorno: ignorable, queda el patrón local.
    }
  }

  return patterns
}

// Feature 43: Next 16 bloquea por anti-SSRF las IPs locales/privadas en el
// optimizador de imágenes (images.dangerouslyAllowLocalIP = false por defecto),
// AUNQUE la URL coincida con un remotePattern. Por eso el cover de Supabase
// Storage local (http://127.0.0.1:54321/storage/v1/object/public/covers/…)
// devolvía 400 '"url" parameter is not allowed' pese al patrón correcto de la f42.
//
// Permitimos IPs locales SOLO cuando el host de Storage es local o el entorno
// NO es producción. En producción el host de Storage es público (*.supabase.co,
// IP pública) y el flag DEBE quedar false: activarlo allí sería un vector SSRF
// (next/image podría optimizar URLs hacia hosts internos de la red privada).
function allowLocalImageIP (): boolean {
  if (process.env.NODE_ENV !== 'production') return true
  const host = supabaseHost()
  return host !== undefined && LOCAL_HOSTS.includes(host)
}

const nextConfig: NextConfig = {
  images: {
    remotePatterns: supabaseRemotePatterns(),
    dangerouslyAllowLocalIP: allowLocalImageIP(),
  },
}

// Plugin de next-intl (feature 56): enlaza por convención ./src/i18n/request.ts
// para resolver locale + mensajes por request. No toca la config de images.
const withNextIntl = createNextIntlPlugin()

export default withNextIntl(nextConfig)
