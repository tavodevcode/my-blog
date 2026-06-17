import type { TypedSupabaseClient } from '@/lib/supabase/server'

import { toIlikePattern } from './ilike-pattern'

// Búsqueda case-insensitive (ilike) de autores por nombre o username, en
// orden alfabético. `stories` es el conteo REAL de posts published y public del
// autor (embed posts!fk con aggregate count; el filtro status + visibility (f40)
// es explícito para que un autor logueado — que ve sus drafts por RLS — obtenga
// el mismo conteo público y los unlisted no lo inflen). Query vacía devuelve [].
// Alimenta la sección AUTHORS de /search (LA8cn): "Wrote N stories".
export async function searchAuthors (supabase: TypedSupabaseClient, query: string) {
  const pattern = toIlikePattern(query)
  if (!pattern) return []

  const { data, error } = await supabase
    .from('profiles')
    .select('id, username, name, avatar_url, posts!posts_author_id_fkey(count)')
    .or(`name.ilike.${pattern},username.ilike.${pattern}`)
    .eq('posts.status', 'published')
    .eq('posts.visibility', 'public')
    // published_at <= now() (f41): los programados no cuentan hasta su fecha.
    .lte('posts.published_at', new Date().toISOString())
    // archived_at is null (f46): los archivados no cuentan.
    .is('posts.archived_at', null)
    .order('name', { ascending: true })

  if (error) throw new Error(`searchAuthors: ${error.message}`)
  return data
    .map(({ posts, ...author }) => ({
      ...author,
      stories: posts[0]?.count ?? 0,
    }))
    // Mismo criterio que el directorio (f33): no surfacear autores sin posts
    // published (cuentas fantasma del E2E de signup que dan 404 en su perfil).
    .filter((author) => author.stories > 0)
}

export type SearchAuthor = Awaited<ReturnType<typeof searchAuthors>>[number]
