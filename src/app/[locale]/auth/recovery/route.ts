import { NextResponse, type NextRequest } from 'next/server'

import { createClient } from '@/lib/supabase/server'

// Canjea el ?code= del correo de reset por una sesión de recovery (flujo
// PKCE de @supabase/ssr). Es un Route Handler — y no la propia página
// /new-password — porque el exchange necesita ESCRIBIR cookies de sesión y
// los Server Components no pueden. /new-password redirige aquí cuando
// recibe el code y volvemos con la URL limpia; si el canje falla (link
// caducado o reutilizado) no hay sesión y la página muestra su estado
// honesto con enlace a /reset-password.
//
// i18n (feature 56): vive bajo [locale]/, así que volvemos a /<locale>/new-password
// con el locale del segmento, conservando el idioma del flujo de recovery.
export async function GET (
  request: NextRequest,
  { params }: { params: Promise<{ locale: string }> }
): Promise<NextResponse> {
  const code = request.nextUrl.searchParams.get('code')

  if (code !== null && code !== '') {
    const supabase = await createClient()
    await supabase.auth.exchangeCodeForSession(code)
  }

  const { locale } = await params
  return NextResponse.redirect(new URL(`/${locale}/new-password`, request.url))
}
