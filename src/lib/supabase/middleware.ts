import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'

import { SUPABASE_PUBLISHABLE_KEY, SUPABASE_URL } from './config'
import type { Database } from './database.types'

// Refresca la sesión de Supabase en cada request (patrón oficial
// @supabase/ssr para Next.js). NO protege rutas: las rutas públicas pasan
// intactas (sin sesión no se escribe ninguna cookie) y la redirección de
// rutas privadas a /signin llega con la feature auth_sign_in_up.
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
  await supabase.auth.getUser()

  return supabaseResponse
}
