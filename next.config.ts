import type { NextConfig } from 'next'

// Host de Supabase Storage para next/image (feature 42): los covers subidos al
// bucket 'covers' se sirven como URL pública /storage/v1/object/public/covers/…
// y next/image los rechaza si su host no está en remotePatterns.
//
// Local: 127.0.0.1:54321 (el stack de `supabase start`). Producción: se deriva
// del host de NEXT_PUBLIC_SUPABASE_URL si está definido (p. ej. *.supabase.co),
// así el mismo build funciona contra cualquier proyecto sin hardcodear el ref.
const SUPABASE_STORAGE_PATH = '/storage/v1/object/public/**'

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
      if (hostname !== '127.0.0.1' && hostname !== 'localhost') {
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

const nextConfig: NextConfig = {
  images: {
    remotePatterns: supabaseRemotePatterns(),
  },
}

export default nextConfig
