import type { TypedSupabaseClient } from '@/lib/supabase/server'

// Carga un draft PROPIO para reabrirlo en /write?draft= (f18). Devuelve
// null para todo lo que no sea "un draft del usuario de la sesión": id
// malformado, post inexistente, draft ajeno (invisible por RLS, pero el
// eq(author_id) lo hace explícito) o post ya published (editar published
// no está en el scope de la feature) — la page responde notFound() honesto.

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export async function getDraftForEdit (supabase: TypedSupabaseClient, draftId: string) {
  // Sin esta validación, un ?draft= arbitrario revienta el cast a uuid de
  // Postgres (22P02) en vez de caer al 404.
  if (!UUID_PATTERN.test(draftId)) return null

  const { data: { user } } = await supabase.auth.getUser()
  if (user === null) return null

  const { data, error } = await supabase
    .from('posts')
    .select('id, title, content, cover_image, visibility, topics (id, name, slug, description)')
    .eq('id', draftId)
    .eq('author_id', user.id)
    .eq('status', 'draft')
    .maybeSingle()

  if (error) throw new Error(`getDraftForEdit: ${error.message}`)
  return data
}

export type DraftForEdit = NonNullable<Awaited<ReturnType<typeof getDraftForEdit>>>
