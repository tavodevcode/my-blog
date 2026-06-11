import type { NextRequest } from 'next/server'

import { updateSession } from '@/lib/supabase/middleware'

export async function middleware (request: NextRequest) {
  return await updateSession(request)
}

export const config = {
  // Todas las rutas salvo assets estáticos. Las rutas públicas no se ven
  // afectadas: sin cookies de sesión, updateSession no escribe nada.
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)',
  ],
}
