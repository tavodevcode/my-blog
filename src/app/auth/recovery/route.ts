import { NextResponse, type NextRequest } from 'next/server'

import { createClient } from '@/lib/supabase/server'

// Canjea el ?code= del correo de reset por una sesión de recovery (flujo
// PKCE de @supabase/ssr). Es un Route Handler — y no la propia página
// /new-password — porque el exchange necesita ESCRIBIR cookies de sesión y
// los Server Components no pueden. /new-password redirige aquí cuando
// recibe el code y volvemos con la URL limpia; si el canje falla (link
// caducado o reutilizado) no hay sesión y la página muestra su estado
// honesto con enlace a /reset-password.
export async function GET (request: NextRequest): Promise<NextResponse> {
  const code = request.nextUrl.searchParams.get('code')

  if (code !== null && code !== '') {
    const supabase = await createClient()
    await supabase.auth.exchangeCodeForSession(code)
  }

  return NextResponse.redirect(new URL('/new-password', request.url))
}
