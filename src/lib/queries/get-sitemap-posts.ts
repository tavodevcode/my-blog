import type { TypedSupabaseClient } from '@/lib/supabase/server'

// Slugs de TODOS los posts published y public (sin límite de paginación del
// feed) para construir src/app/sitemap.ts. Los unlisted (f40) NO van al sitemap:
// son accesibles solo por link directo, nunca anunciados. Los programados (f41,
// published_at futura) tampoco se anuncian hasta su fecha. Los archivados (f46)
// tampoco: salen de la circulación pública. Solo los campos que el sitemap
// necesita: slug y la fecha para <lastmod>. Orden recientes primero.
export async function getSitemapPosts (supabase: TypedSupabaseClient) {
  const { data, error } = await supabase
    .from('posts')
    .select('slug, published_at')
    .eq('status', 'published')
    .eq('visibility', 'public')
    .lte('published_at', new Date().toISOString())
    .is('archived_at', null)
    .order('published_at', { ascending: false })

  if (error) throw new Error(`getSitemapPosts: ${error.message}`)
  return data
}

export type SitemapPost = Awaited<ReturnType<typeof getSitemapPosts>>[number]
