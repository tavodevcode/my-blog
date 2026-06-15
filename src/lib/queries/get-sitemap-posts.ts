import type { TypedSupabaseClient } from '@/lib/supabase/server'

// Slugs de TODOS los posts published (sin límite de paginación del feed) para
// construir src/app/sitemap.ts. Solo los campos que el sitemap necesita: slug
// y la fecha para <lastmod>. Orden recientes primero (estable y útil).
export async function getSitemapPosts (supabase: TypedSupabaseClient) {
  const { data, error } = await supabase
    .from('posts')
    .select('slug, published_at')
    .eq('status', 'published')
    .order('published_at', { ascending: false })

  if (error) throw new Error(`getSitemapPosts: ${error.message}`)
  return data
}

export type SitemapPost = Awaited<ReturnType<typeof getSitemapPosts>>[number]
