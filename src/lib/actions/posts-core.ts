import type { TypedSupabaseClient } from '@/lib/supabase/server'

// ── Publish date (feature 41) ───────────────────────────────────────────────
//
// Resuelve la "Publish date" del editor en el timestamp que se persiste en
// posts.published_at. Pura (sin 'use server', sin DB): la Server Action
// publishPost (posts.ts) la usa y los unit tests la ejercitan directamente
// (mismo patrón que deleteDraftRow). El `now` es inyectable para tests
// deterministas; en producción cae a Date.now().
//
// Reglas (decisión de producto, documentada en progress/impl_scheduled_publish.md):
//   * vacío/ausente        → now() (Publish now, comportamiento actual).
//   * no parseable          → error claro (no se escribe nada).
//   * pasada (con margen)   → now(): una fecha pasada PUBLICA YA en vez de
//                             rechazarse (más amable que un error).
//   * futura                → esa fecha: post programado (published_at futura,
//                             no visible para anon hasta entonces).

// El datetime-local no maneja segundos: una elección "para ya" puede llegar
// unos segundos en el pasado. Dentro de este margen se trata como now().
export const PUBLISH_AT_PAST_TOLERANCE_MS = 60_000

export type PublishAtResult =
  | { ok: true, publishedAt: string }
  | { ok: false, error: string }

export const INVALID_PUBLISH_DATE_MESSAGE =
  'That publish date isn\'t valid. Pick a date and time, or leave it empty to publish now.'

// `raw` es el value del input datetime-local: hora LOCAL sin zona
// ('2026-09-01T14:30') o ''. new Date(raw) la interpreta en la zona del
// servidor — la misma con la que formatPostDate renderiza published_at, así
// que lo elegido y lo mostrado coinciden.
export function resolvePublishAt (raw: string, now: number = Date.now()): PublishAtResult {
  const trimmed = raw.trim()
  if (trimmed === '') return { ok: true, publishedAt: new Date(now).toISOString() }

  const parsed = new Date(trimmed)
  if (Number.isNaN(parsed.getTime())) {
    return { ok: false, error: INVALID_PUBLISH_DATE_MESSAGE }
  }
  if (parsed.getTime() <= now + PUBLISH_AT_PAST_TOLERANCE_MS) {
    return { ok: true, publishedAt: new Date(now).toISOString() }
  }
  return { ok: true, publishedAt: parsed.toISOString() }
}

// Núcleo del borrado de drafts (feature 18). Sin 'use server': la Server
// Action deleteDraft (posts.ts) lo envuelve (auth + revalidate) y los tests
// de integración lo ejercitan directo con clientes reales del stack local
// (mismo patrón que engagement-core, f11).
//
// Doble cinturón: el filtro status='draft' garantiza que JAMÁS se borra un
// post published (eso sería despublicar sin querer), y la RLS
// posts_delete_own garantiza que jamás se borra un post ajeno. En ambos
// casos el delete afecta 0 filas y devolvemos false (error honesto arriba).
export async function deleteDraftRow (
  supabase: TypedSupabaseClient,
  postId: string
): Promise<boolean> {
  const { data, error } = await supabase
    .from('posts')
    .delete()
    .eq('id', postId)
    .eq('status', 'draft')
    .select('id')
    .maybeSingle()

  if (error) throw new Error(`deleteDraftRow: ${error.message}`)
  return data !== null
}

// Núcleo de archivar/desarchivar (feature 46). Sin 'use server': las Server
// Actions archivePost/unarchivePost (posts.ts) lo envuelven (auth + revalidate)
// y los tests de integración lo ejercitan directo con clientes reales (mismo
// patrón que deleteDraftRow).
//
// Archivar es reversible (a diferencia de borrar): set archived_at = now(),
// desarchivar = null. NO toca status: un post archivado conserva si era draft o
// published, y al desarchivar vuelve a su lista natural. La RLS posts_update_own
// garantiza que jamás se archiva un post ajeno: el update afecta 0 filas y
// devolvemos false (error honesto arriba, igual que deleteDraftRow).
export async function setPostArchived (
  supabase: TypedSupabaseClient,
  postId: string,
  archived: boolean
): Promise<boolean> {
  const { data, error } = await supabase
    .from('posts')
    .update({ archived_at: archived ? new Date().toISOString() : null })
    .eq('id', postId)
    .select('id')
    .maybeSingle()

  if (error) throw new Error(`setPostArchived: ${error.message}`)
  return data !== null
}
