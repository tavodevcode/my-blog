import type { TypedSupabaseClient } from '@/lib/supabase/server'

import { POST_SUMMARY_SELECT } from './post-summary'

const DEFAULT_FEED_LIMIT = 20

export interface FeedPageOptions {
  limit?: number
  offset?: number
}

// Feed principal: posts published y public (los unlisted, f40, no aparecen en
// listados — solo se leen por link directo) ordenados de más reciente a antiguo.
// El filtro published_at <= now() (f41) excluye los posts programados: la RLS ya
// los oculta para anon, pero el dueño no debe verlos en listados públicos hasta
// su fecha. archived_at is null (f46) excluye los archivados (misma defensa en
// profundidad: la RLS los oculta para anon, pero el dueño tampoco los ve aquí).
export async function getFeedPosts (
  supabase: TypedSupabaseClient,
  { limit = DEFAULT_FEED_LIMIT, offset = 0 }: FeedPageOptions = {}
) {
  const { data, error } = await supabase
    .from('posts')
    .select(POST_SUMMARY_SELECT)
    .eq('status', 'published')
    .eq('visibility', 'public')
    .lte('published_at', new Date().toISOString())
    .is('archived_at', null)
    .order('published_at', { ascending: false })
    .range(offset, offset + limit - 1)

  if (error) throw new Error(`getFeedPosts: ${error.message}`)
  return data
}

export type FeedPost = Awaited<ReturnType<typeof getFeedPosts>>[number]
