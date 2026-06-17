import type { TypedSupabaseClient } from '@/lib/supabase/server'

// Detalle completo para el Article Reader: añade content y la bio del autor
// al shape de listado. Solo posts published: un slug inexistente (o draft
// para quien no es su autor) devuelve null y la página responde notFound().
const POST_DETAIL_SELECT =
  'id, title, slug, excerpt, content, cover_image, published_at, author:profiles!posts_author_id_fkey (id, username, name, bio, avatar_url), topics (name, slug)'

export async function getPostBySlug (supabase: TypedSupabaseClient, slug: string) {
  const { data, error } = await supabase
    .from('posts')
    .select(POST_DETAIL_SELECT)
    .eq('slug', slug)
    .eq('status', 'published')
    .maybeSingle()

  if (error) throw new Error(`getPostBySlug: ${error.message}`)
  return data
}

export type PostDetail = NonNullable<Awaited<ReturnType<typeof getPostBySlug>>>
