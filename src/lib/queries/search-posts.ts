import type { TypedSupabaseClient } from '@/lib/supabase/server'

import { POST_SUMMARY_SELECT } from './post-summary'

// Búsqueda case-insensitive (ilike) por título o excerpt, solo sobre posts
// published, del más reciente al más antiguo. Query vacía devuelve [].
export async function searchPosts (supabase: TypedSupabaseClient, query: string) {
  const pattern = toIlikePattern(query)
  if (!pattern) return []

  const { data, error } = await supabase
    .from('posts')
    .select(POST_SUMMARY_SELECT)
    .eq('status', 'published')
    .or(`title.ilike.${pattern},excerpt.ilike.${pattern}`)
    .order('published_at', { ascending: false })

  if (error) throw new Error(`searchPosts: ${error.message}`)
  return data
}

export type SearchPost = Awaited<ReturnType<typeof searchPosts>>[number]

// La gramática de .or() de PostgREST reserva coma, paréntesis, comillas y
// backslash: se sustituyen por espacios para que un input arbitrario del
// usuario nunca rompa el filtro (degrada la búsqueda, no la seguridad:
// PostgREST parametriza los valores).
function toIlikePattern (raw: string): string | null {
  const term = raw.replace(/[,()"\\]/g, ' ').replace(/\s+/g, ' ').trim()
  if (!term) return null
  return `%${term}%`
}
