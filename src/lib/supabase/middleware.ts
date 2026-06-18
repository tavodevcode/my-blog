import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'

import { routing } from '@/i18n/routing'
import { SUPABASE_PUBLISHABLE_KEY, SUPABASE_URL } from './config'
import type { Database } from './database.types'

// Rutas que exigen sesión (docs/architecture.md). Aunque algunas aún no
// existan (f10/17/18/19), la redirección a /signin ocurre ANTES del 404.
const PROTECTED_PREFIXES = ['/write', '/library', '/dashboard', '/settings'] as const

// Con sesión, las pantallas de auth no aportan nada: vuelven a /.
const AUTH_ROUTES = ['/signin', '/signup'] as const

function isProtectedPath (pathname: string): boolean {
  return PROTECTED_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  )
}

// Con i18n (feature 56) los paths llegan prefijados (`/es/dashboard`). Quitamos
// el prefijo de locale para comparar contra las constantes sin-prefijo y lo
// devolvemos para re-prefijar los redirects. Sin prefijo válido → defaultLocale
// y el path tal cual (cubre paths que el proxy aún no normalizó).
function stripLocale (pathname: string): { locale: string, rest: string } {
  const seg = pathname.split('/')[1]
  if (routing.locales.includes(seg as typeof routing.locales[number])) {
    return { locale: seg, rest: pathname.slice(seg.length + 1) || '/' }
  }
  return { locale: routing.defaultLocale, rest: pathname }
}

// Redirección que conserva las cookies de sesión ya escritas en la
// respuesta del middleware (patrón oficial @supabase/ssr: al crear una
// respuesta nueva hay que copiar las cookies de la original).
function redirectKeepingCookies (
  request: NextRequest,
  supabaseResponse: NextResponse,
  pathname: string
): NextResponse {
  const url = request.nextUrl.clone()
  url.pathname = pathname
  url.search = ''
  const redirectResponse = NextResponse.redirect(url)
  supabaseResponse.cookies.getAll().forEach((cookie) => {
    redirectResponse.cookies.set(cookie)
  })
  return redirectResponse
}

// Refresca la sesión de Supabase en cada request (patrón oficial
// @supabase/ssr para Next.js) y protege las rutas privadas: sin sesión
// redirigen a /signin; con sesión, /signin y /signup vuelven a /.
export async function updateSession (request: NextRequest): Promise<NextResponse> {
  let supabaseResponse = NextResponse.next({ request })

  const supabase = createServerClient<Database>(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
    cookies: {
      getAll () {
        return request.cookies.getAll()
      },
      setAll (cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value))
        supabaseResponse = NextResponse.next({ request })
        cookiesToSet.forEach(({ name, value, options }) => {
          supabaseResponse.cookies.set(name, value, options)
        })
      },
    },
  })

  // IMPORTANTE: no ejecutar lógica entre createServerClient y getUser().
  // getUser() valida el token contra el servidor de Auth y, si caducó,
  // dispara el refresh; el setAll de arriba escribe la sesión renovada
  // tanto en la request (para este render) como en la respuesta (cookies
  // del navegador).
  const { data: { user } } = await supabase.auth.getUser()

  const { pathname } = request.nextUrl
  // El proxy compone next-intl primero, así que aquí el path ya viene prefijado:
  // des-prefijamos para comparar y re-prefijamos los redirects con el mismo locale.
  const { locale, rest } = stripLocale(pathname)

  if (user === null && isProtectedPath(rest)) {
    return redirectKeepingCookies(request, supabaseResponse, `/${locale}/signin`)
  }

  if (user !== null && AUTH_ROUTES.some((route) => rest === route)) {
    return redirectKeepingCookies(request, supabaseResponse, `/${locale}`)
  }

  return supabaseResponse
}
