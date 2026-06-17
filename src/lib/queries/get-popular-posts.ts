import type { TypedSupabaseClient } from '@/lib/supabase/server'

import { POST_SUMMARY_SELECT } from './post-summary'

const DEFAULT_POPULAR_LIMIT = 20

// Feed "Popular" (tab del home, f49): mismos posts del feed Latest pero
// ordenados por claps acumulados desc en vez de por fecha. Reusa el patrón de
// getFeaturedPosts (`claps (count)` + suma en memoria); empate → más reciente
// primero. Devuelve el mismo shape de card que getFeedPosts (sin exponer el
// clapTotal: la PostCard no lo muestra), para encajar tal cual en FeedGrid.
//
// Respeta los 3 filtros de listado público, idénticos a getFeedPosts /
// getFeaturedPosts: visibility='public' (f40), published_at <= now() (f41) y
// archived_at is null (f46). No reinventa el filtrado: es el mismo criterio.
export async function getPopularPosts (
  supabase: TypedSupabaseClient,
  limit: number = DEFAULT_POPULAR_LIMIT
) {
  const { data, error } = await supabase
    .from('posts')
    .select(`${POST_SUMMARY_SELECT}, claps (count)`)
    .eq('status', 'published')
    .eq('visibility', 'public')
    .lte('published_at', new Date().toISOString())
    .is('archived_at', null)

  if (error) throw new Error(`getPopularPosts: ${error.message}`)

  return data
    .map(({ claps, ...post }) => ({
      post,
      clapTotal: claps.reduce((total, clap) => total + clap.count, 0),
    }))
    .sort(
      (a, b) =>
        b.clapTotal - a.clapTotal ||
        (b.post.published_at ?? '').localeCompare(a.post.published_at ?? '')
    )
    .slice(0, limit)
    .map(({ post }) => post)
}

export type PopularPost = Awaited<ReturnType<typeof getPopularPosts>>[number]
