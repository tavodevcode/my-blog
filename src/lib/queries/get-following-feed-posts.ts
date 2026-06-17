import type { TypedSupabaseClient } from '@/lib/supabase/server'

import { getFollowingAuthorIds } from './get-following'
import { POST_SUMMARY_SELECT } from './post-summary'

const DEFAULT_FOLLOWING_LIMIT = 20

// Feed "Following" (tab del home, f49): posts de los autores que sigue el
// viewer (sistema de follows de la f48), ordenados de más reciente a antiguo.
// Resuelve primero los ids seguidos con getFollowingAuthorIds (anon/vacío → []
// sin tocar la DB) y filtra author_id in (...). Sin follows → [] (sin disparar
// un `.in('author_id', [])` que en PostgREST traería 0 filas igualmente, pero
// evitamos el round-trip). La page decide el empty/anon state sobre este []
// (anon vs logueado-sin-follows).
//
// Respeta los 3 filtros de listado público, idénticos a getFeedPosts:
// visibility='public' (f40), published_at <= now() (f41) y archived_at is null
// (f46). Mismo criterio que el resto de listados, no uno nuevo.
export async function getFollowingFeedPosts (
  supabase: TypedSupabaseClient,
  viewerId: string | null,
  limit: number = DEFAULT_FOLLOWING_LIMIT
) {
  const followingIds = await getFollowingAuthorIds(supabase, viewerId)
  if (followingIds.length === 0) return []

  const { data, error } = await supabase
    .from('posts')
    .select(POST_SUMMARY_SELECT)
    .eq('status', 'published')
    .eq('visibility', 'public')
    .lte('published_at', new Date().toISOString())
    .is('archived_at', null)
    .in('author_id', followingIds)
    .order('published_at', { ascending: false })
    .limit(limit)

  if (error) throw new Error(`getFollowingFeedPosts: ${error.message}`)
  return data
}

export type FollowingFeedPost = Awaited<ReturnType<typeof getFollowingFeedPosts>>[number]
