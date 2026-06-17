import type { TypedSupabaseClient } from '@/lib/supabase/server'

// Directorio de topics (/topics, sin frame Pencil: construido consistente con
// el sistema, header al estilo de /authors). TODOS los topics con su conteo de
// posts published (embed m2m topics→posts vía post_topics con aggregate count,
// mismo patrón que getTopTopics/getAuthorsDirectory). El filtro status
// published + visibility public (f40) es explícito para que un autor logueado
// (que ve sus drafts por RLS) obtenga los mismos conteos públicos y los
// unlisted no inflen el conteo. Orden: stories desc con desempate
// alfabético por nombre (orden determinista, igual criterio que el directorio
// de autores). A diferencia de getTopTopics, NO filtra topics sin posts: el
// índice los muestra todos (un topic vacío sigue siendo una sección válida).
export interface DirectoryTopic {
  id: string
  name: string
  slug: string
  description: string | null
  /** Posts published asociados al topic (vía post_topics). */
  stories: number
}

export async function getTopicsDirectory (
  supabase: TypedSupabaseClient
): Promise<DirectoryTopic[]> {
  const { data, error } = await supabase
    .from('topics')
    .select('id, name, slug, description, posts(count)')
    .eq('posts.status', 'published')
    .eq('posts.visibility', 'public')
    // published_at <= now() (f41): los programados no cuentan hasta su fecha.
    .lte('posts.published_at', new Date().toISOString())
    // archived_at is null (f46): los archivados no cuentan.
    .is('posts.archived_at', null)

  if (error) throw new Error(`getTopicsDirectory: ${error.message}`)

  return (data ?? [])
    .map(({ posts, ...topic }) => ({
      ...topic,
      stories: posts[0]?.count ?? 0,
    }))
    .sort((a, b) => b.stories - a.stories || a.name.localeCompare(b.name))
}
