import type { TypedSupabaseClient } from '@/lib/supabase/server'

import { POST_SUMMARY_SELECT } from './post-summary'

const DEFAULT_FEATURED_LIMIT = 3

// "Featured" = los posts published con más claps acumulados; empate, el más
// reciente primero. El esquema (feature supabase_schema_seed) no tiene flag
// editorial de destacado, así que el criterio es el aplauso de los lectores.
// La suma se calcula en memoria: el volumen de un blog personal no justifica
// una vista/RPC, y este criterio puede cambiar cuando exista flag editorial.
export async function getFeaturedPosts (
  supabase: TypedSupabaseClient,
  limit: number = DEFAULT_FEATURED_LIMIT
) {
  const { data, error } = await supabase
    .from('posts')
    .select(`${POST_SUMMARY_SELECT}, claps (count)`)
    .eq('status', 'published')
    .eq('visibility', 'public')
    // published_at <= now() (f41): los posts programados no se destacan hasta su fecha.
    .lte('published_at', new Date().toISOString())
    // archived_at is null (f46): un archivado no se destaca.
    .is('archived_at', null)

  if (error) throw new Error(`getFeaturedPosts: ${error.message}`)

  return data
    .map(({ claps, ...post }) => ({
      ...post,
      clapTotal: claps.reduce((total, clap) => total + clap.count, 0),
    }))
    .sort(
      (a, b) =>
        b.clapTotal - a.clapTotal ||
        (b.published_at ?? '').localeCompare(a.published_at ?? '')
    )
    .slice(0, limit)
}

export type FeaturedPost = Awaited<ReturnType<typeof getFeaturedPosts>>[number]
