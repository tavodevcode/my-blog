import type { TypedSupabaseClient } from '@/lib/supabase/server'

// Stats reales del Author Profile (frame n48PY). El diseño muestra
// "stories · followers · following", pero no hay tabla follows en el
// esquema: decisión registrada en progress/explore_author_profile.md —
// "N stories · N claps", ambos desde la DB. Query propia (no se computa
// sobre getAuthorPosts) para que sea testeable y reutilizable (la f15
// y la f18 muestran counts parecidos).

export interface AuthorStats {
  /** Posts published del autor. */
  stories: number
  /** Claps recibidos: suma de counts sobre sus posts published. */
  claps: number
}

export async function getAuthorStats (
  supabase: TypedSupabaseClient,
  authorId: string
): Promise<AuthorStats> {
  // El embed posts!inner permite filtrar claps por autor del post; el
  // filtro status published + visibility public (f40) es explícito para que
  // el propio autor logueado (que sí ve sus drafts por RLS) obtenga los
  // mismos counts públicos, y para que el stat "stories" coincida con el grid
  // (getAuthorPosts también excluye unlisted): nada de "5 stories, 4 visibles".
  // published_at <= now() (f41): los programados no suman a stories ni claps
  // del perfil público hasta su fecha (el grid getAuthorPosts tampoco los lista).
  // archived_at is null (f46): los archivados tampoco suman (fuera del grid).
  const nowIso = new Date().toISOString()
  const [postsResult, clapsResult] = await Promise.all([
    supabase
      .from('posts')
      .select('id', { count: 'exact', head: true })
      .eq('author_id', authorId)
      .eq('status', 'published')
      .eq('visibility', 'public')
      .lte('published_at', nowIso)
      .is('archived_at', null),
    supabase
      .from('claps')
      .select('count, post:posts!inner(author_id, status, visibility, published_at, archived_at)')
      .eq('post.author_id', authorId)
      .eq('post.status', 'published')
      .eq('post.visibility', 'public')
      .lte('post.published_at', nowIso)
      .is('post.archived_at', null),
  ])

  if (postsResult.error) throw new Error(`getAuthorStats: ${postsResult.error.message}`)
  if (clapsResult.error) throw new Error(`getAuthorStats: ${clapsResult.error.message}`)

  const claps = (clapsResult.data ?? []).reduce((sum, row) => sum + row.count, 0)
  return { stories: postsResult.count ?? 0, claps }
}
