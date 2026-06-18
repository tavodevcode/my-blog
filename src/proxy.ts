import createMiddleware from 'next-intl/middleware'
import { type NextRequest } from 'next/server'

import { routing } from '@/i18n/routing'
import { updateSession } from '@/lib/supabase/middleware'

// Proxy compuesto (feature 56): Next 16.2.9 deprecó `middleware.ts` → `proxy.ts`
// (warnOnce oficial; tener ambos lanza error). La función debe llamarse `proxy`.
// Encadenamos i18n-routing PRIMERO y Supabase `updateSession` DESPUÉS, fusionando
// cookies en cada rama, porque el prefijo de locale es estructural (define el path
// canónico) y la auth razona sobre el path YA prefijado (`/es/dashboard`).
const handleI18nRouting = createMiddleware(routing)

export async function proxy (request: NextRequest) {
  // 1) next-intl: resuelve locale, redirige '/'→'/es', normaliza el prefijo.
  const intlResponse = handleI18nRouting(request)

  // Si next-intl decidió REDIRIGIR (p. ej. '/'→'/es' o normalización del prefijo),
  // respetarlo y NO correr auth sobre una URL que va a cambiar (evita doble redirect
  // y cookies de sesión perdidas). Un rewrite (x-middleware-rewrite) SÍ sigue a auth:
  // la URL final no cambia, solo el render interno.
  const isRedirect = intlResponse.headers.has('location')
  const isRewrite = intlResponse.headers.has('x-middleware-rewrite')
  if (isRedirect) return intlResponse

  // 2) Supabase: refresca sesión + protege rutas (con el path ya prefijado).
  const authResponse = await updateSession(request)

  // Si auth redirige (sin sesión en /es/dashboard → /es/signin), gana auth, pero
  // conservamos las cookies de locale que next-intl pudo setear en su respuesta.
  if (authResponse.headers.has('location')) {
    intlResponse.cookies.getAll().forEach((cookie) => authResponse.cookies.set(cookie))
    return authResponse
  }

  // 3) Sin redirects: fusionar cookies de sesión (authResponse) sobre la respuesta
  //    de next-intl en caso de rewrite (lleva los headers de routing), o usar la de
  //    auth directamente en caso normal.
  const merged = isRewrite ? intlResponse : authResponse
  authResponse.cookies.getAll().forEach((cookie) => merged.cookies.set(cookie))
  return merged
}

export const config = {
  // Igual filosofía que el matcher anterior, pero sin excluir sitemap/robots/feed
  // por nombre (next-intl recomienda excluir solo assets y rutas con punto). Los
  // handlers a nivel app (/sitemap.xml, /robots.txt, /feed.xml) se excluyen aquí.
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|sitemap.xml|robots.txt|feed.xml|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)',
  ],
}
