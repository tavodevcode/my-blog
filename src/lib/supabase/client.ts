import { createBrowserClient } from '@supabase/ssr'

import { SUPABASE_PUBLISHABLE_KEY, SUPABASE_URL } from './config'
import type { Database } from './database.types'

// Cliente Supabase para Client Components ("use client").
// createBrowserClient devuelve un singleton por pestaña: es seguro llamarlo
// en cada componente que lo necesite.
export function createClient () {
  return createBrowserClient<Database>(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY)
}
