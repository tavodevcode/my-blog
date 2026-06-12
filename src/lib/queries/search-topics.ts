import type { TypedSupabaseClient } from '@/lib/supabase/server'

import { toIlikePattern } from './ilike-pattern'

// Búsqueda case-insensitive (ilike) de topics por nombre, en orden
// alfabético. Query vacía devuelve []. Alimenta la sección TOPICS de
// /search (LA8cn): pills → /topic/[slug].
export async function searchTopics (supabase: TypedSupabaseClient, query: string) {
  const pattern = toIlikePattern(query)
  if (!pattern) return []

  const { data, error } = await supabase
    .from('topics')
    .select('id, name, slug')
    .ilike('name', pattern)
    .order('name', { ascending: true })

  if (error) throw new Error(`searchTopics: ${error.message}`)
  return data
}

export type SearchTopic = Awaited<ReturnType<typeof searchTopics>>[number]
