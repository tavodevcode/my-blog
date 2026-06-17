import type { TypedSupabaseClient } from '@/lib/supabase/server'

// Directorio de autores (/authors, frame J27HlC): TODOS los profiles con sus
// stats reales — stories (posts published, embed count patrón searchAuthors)
// y claps recibidos (mismo criterio que getAuthorStats de la f12, para que
// la card y el perfil muestren los mismos números). Dos queries en batch y
// agregación en JS: sin N+1 por autor. El filtro status published + visibility
// public (f40) es explícito para que un autor logueado (que ve sus drafts por
// RLS) obtenga los mismos conteos públicos y los unlisted no inflen las stats.
// Orden: stories desc, desempate alfabético
// por nombre (decisión en progress/explore_authors_directory.md).

export interface DirectoryAuthor {
  id: string
  username: string
  name: string
  avatar_url: string | null
  bio: string | null
  /** Posts published del autor. */
  stories: number
  /** Claps recibidos: suma de counts sobre sus posts published. */
  claps: number
}

export async function getAuthorsDirectory (
  supabase: TypedSupabaseClient
): Promise<DirectoryAuthor[]> {
  // published_at <= now() (f41): los programados no inflan stories ni claps del
  // autor hasta su fecha (mismo criterio que getAuthorStats/getAuthorPosts).
  // archived_at is null (f46): los archivados tampoco inflan los conteos.
  const nowIso = new Date().toISOString()
  const [profilesResult, clapsResult] = await Promise.all([
    supabase
      .from('profiles')
      .select('id, username, name, avatar_url, bio, posts!posts_author_id_fkey(count)')
      .eq('posts.status', 'published')
      .eq('posts.visibility', 'public')
      .lte('posts.published_at', nowIso)
      .is('posts.archived_at', null),
    supabase
      .from('claps')
      .select('count, post:posts!inner(author_id, status, visibility, published_at, archived_at)')
      .eq('post.status', 'published')
      .eq('post.visibility', 'public')
      .lte('post.published_at', nowIso)
      .is('post.archived_at', null),
  ])

  if (profilesResult.error) {
    throw new Error(`getAuthorsDirectory: ${profilesResult.error.message}`)
  }
  if (clapsResult.error) {
    throw new Error(`getAuthorsDirectory: ${clapsResult.error.message}`)
  }

  const clapsByAuthor = new Map<string, number>()
  for (const row of clapsResult.data ?? []) {
    const authorId = row.post.author_id
    clapsByAuthor.set(authorId, (clapsByAuthor.get(authorId) ?? 0) + row.count)
  }

  return (profilesResult.data ?? [])
    .map(({ posts, ...author }) => ({
      ...author,
      stories: posts[0]?.count ?? 0,
      claps: clapsByAuthor.get(author.id) ?? 0,
    }))
    // Solo autores con >=1 post published: excluye cuentas fantasma (E2E de
    // signup) cuyo perfil luego da notFound(). Los autores del seed (todos con
    // posts) no se ven afectados.
    .filter((author) => author.stories > 0)
    .sort((a, b) => b.stories - a.stories || a.name.localeCompare(b.name))
}
