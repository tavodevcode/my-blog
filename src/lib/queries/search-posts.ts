import type { TypedSupabaseClient } from '@/lib/supabase/server'

import { toIlikePattern } from './ilike-pattern'
import { POST_SUMMARY_SELECT } from './post-summary'

// Búsqueda case-insensitive (ilike) por título o excerpt, solo sobre posts
// published y public (los unlisted, f40, no se indexan), del más reciente al
// más antiguo. El filtro published_at <= now() (f41) deja fuera los programados;
// archived_at is null (f46) deja fuera los archivados. Query vacía devuelve [].
export async function searchPosts (supabase: TypedSupabaseClient, query: string) {
  const pattern = toIlikePattern(query)
  if (!pattern) return []

  const { data, error } = await supabase
    .from('posts')
    .select(POST_SUMMARY_SELECT)
    .eq('status', 'published')
    .eq('visibility', 'public')
    .lte('published_at', new Date().toISOString())
    .is('archived_at', null)
    .or(`title.ilike.${pattern},excerpt.ilike.${pattern}`)
    .order('published_at', { ascending: false })

  if (error) throw new Error(`searchPosts: ${error.message}`)
  return data
}

export type SearchPost = Awaited<ReturnType<typeof searchPosts>>[number]
