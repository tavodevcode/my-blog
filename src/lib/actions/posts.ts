'use server'

import { getLocale, getTranslations } from 'next-intl/server'
import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'

import { localizedPath } from '@/i18n/server-redirect'
import { deriveExcerpt } from '@/lib/excerpt'
import { deleteDraftRow, resolvePublishAt, setPostArchived } from '@/lib/actions/posts-core'
import { slugify } from '@/lib/slugify'
import { createClient } from '@/lib/supabase/server'
import type { TypedSupabaseClient } from '@/lib/supabase/server'

// Server Actions del editor /write (feature 10) y del dashboard (f18).
// Mismo patrón que las de auth (f8): errores tipados que el formulario
// muestra inline vía useActionState; nunca pantalla rota. RLS (f4)
// restringe insert/update/delete al dueño: aquí solo se valida forma y se
// resuelve el slug único.
//
// i18n (feature 57): los mensajes de error visibles salen del namespace
// `errors.posts` vía getTranslations (locale del request). `resolvePublishAt`
// (posts-core, puro) sigue devolviendo su discriminated result; aquí se
// traduce a `invalidPublishDate` para no acoplar el núcleo a i18n.

export interface EditorFormState {
  error: string | null
  /** id del draft creado/actualizado: el form lo re-envía como hidden. */
  draftId: string | null
  /** ISO timestamp del último guardado, para el Draft Badge del Editor Bar. */
  savedAt: string | null
}

// Código SQLSTATE de unique_violation: colisión con un slug que la RLS nos
// ocultaba (draft de otro autor). Se reintenta una vez con sufijo aleatorio.
const UNIQUE_VIOLATION = '23505'

// Visibilidad del post (f40): 'public' aparece en listados; 'unlisted' solo se
// lee por link directo. Espejo del enum public.post_visibility de la DB.
export type PostVisibility = 'public' | 'unlisted'

// Forma robusta: un value ajeno al enum (form manipulada) cae a 'public', el
// default seguro — nunca persiste un valor inválido ni revienta el insert.
function readVisibility (formData: FormData): PostVisibility {
  return formData.get('visibility') === 'unlisted' ? 'unlisted' : 'public'
}

interface EditorFields {
  draftId: string | null
  title: string
  content: string
  coverImage: string | null
  topicIds: string[]
  visibility: PostVisibility
}

function readFields (formData: FormData): EditorFields {
  const draftId = String(formData.get('draftId') ?? '').trim()
  const coverImage = String(formData.get('cover') ?? '').trim()
  return {
    draftId: draftId === '' ? null : draftId,
    title: String(formData.get('title') ?? '').trim(),
    content: String(formData.get('body') ?? '').trim(),
    coverImage: coverImage === '' ? null : coverImage,
    topicIds: formData.getAll('topicIds').map(String).filter((id) => id !== ''),
    visibility: readVisibility(formData),
  }
}

// Slug único: parte de slugify(title) y sufija -2, -3… contra los slugs ya
// tomados que esta sesión puede VER (published de todos + propios). Los
// drafts ajenos son invisibles por RLS: esa colisión residual la captura el
// reintento por 23505 de quien llama.
async function resolveUniqueSlug (
  supabase: TypedSupabaseClient,
  title: string,
  excludeId: string | null
): Promise<string> {
  const base = slugify(title) === '' ? 'untitled' : slugify(title)

  let query = supabase.from('posts').select('slug').like('slug', `${base}%`)
  if (excludeId !== null) query = query.neq('id', excludeId)
  const { data, error } = await query
  if (error !== null) throw new Error(`resolveUniqueSlug: ${error.message}`)

  const taken = new Set(data.map((row) => row.slug))
  if (!taken.has(base)) return base
  for (let suffix = 2; ; suffix++) {
    const candidate = `${base}-${suffix}`
    if (!taken.has(candidate)) return candidate
  }
}

function randomSlugSuffix (slug: string): string {
  return `${slug}-${Date.now().toString(36).slice(-4)}`
}

// Reemplaza los topics del post por los seleccionados (delete + insert:
// la tabla puente no tiene updated_at ni nada que conservar).
async function syncPostTopics (
  supabase: TypedSupabaseClient,
  postId: string,
  topicIds: string[]
): Promise<string | null> {
  const { error: deleteError } = await supabase
    .from('post_topics')
    .delete()
    .eq('post_id', postId)
  if (deleteError !== null) return deleteError.message

  if (topicIds.length === 0) return null
  const { error: insertError } = await supabase
    .from('post_topics')
    .insert(topicIds.map((topicId) => ({ post_id: postId, topic_id: topicId })))
  return insertError?.message ?? null
}

export async function saveDraft (
  _prevState: EditorFormState,
  formData: FormData
): Promise<EditorFormState> {
  const t = await getTranslations('errors.posts')
  const fields = readFields(formData)
  const failed = (error: string): EditorFormState =>
    ({ error, draftId: fields.draftId, savedAt: null })

  if (fields.title === '') {
    return failed(t('draftTitleRequired'))
  }

  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (user === null) redirect(localizedPath(await getLocale(), '/signin'))

  const row = {
    title: fields.title,
    content: fields.content,
    excerpt: deriveExcerpt(fields.content),
    cover_image: fields.coverImage,
    visibility: fields.visibility,
  }

  let postId = fields.draftId
  if (postId === null) {
    let slug = await resolveUniqueSlug(supabase, fields.title, null)
    let inserted = await supabase
      .from('posts')
      .insert({ ...row, slug, author_id: user.id, status: 'draft' })
      .select('id')
      .single()
    if (inserted.error?.code === UNIQUE_VIOLATION) {
      slug = randomSlugSuffix(slug)
      inserted = await supabase
        .from('posts')
        .insert({ ...row, slug, author_id: user.id, status: 'draft' })
        .select('id')
        .single()
    }
    if (inserted.error !== null) {
      return failed(t('draftSaveFailed'))
    }
    postId = inserted.data.id
  } else {
    // El slug del draft no se regenera al actualizar: se fija al crear y,
    // definitivamente, al publicar (cuando el título ya es el final).
    const { data, error } = await supabase
      .from('posts')
      .update(row)
      .eq('id', postId)
      .select('id')
      .maybeSingle()
    if (error !== null || data === null) {
      return failed(t('draftSaveFailed'))
    }
  }

  const topicsError = await syncPostTopics(supabase, postId, fields.topicIds)
  if (topicsError !== null) {
    return failed(t('draftTagsFailed'))
  }

  return { error: null, draftId: postId, savedAt: new Date().toISOString() }
}

export async function publishPost (
  _prevState: EditorFormState,
  formData: FormData
): Promise<EditorFormState> {
  const t = await getTranslations('errors.posts')
  const fields = readFields(formData)
  const failed = (error: string): EditorFormState =>
    ({ error, draftId: fields.draftId, savedAt: null })

  if (fields.title === '') {
    return failed(t('publishTitleRequired'))
  }
  if (fields.content === '') {
    return failed(t('publishContentRequired'))
  }
  if (fields.topicIds.length === 0) {
    return failed(t('publishTagsRequired'))
  }

  // Publish date (f41): vacío/pasada → now(); futura → post programado. Una
  // fecha presente pero no parseable se rechaza con mensaje claro. Se resuelve
  // ANTES de tocar la DB para no escribir nada si la fecha es inválida. El
  // núcleo (posts-core) es puro: aquí se traduce su error a `invalidPublishDate`.
  const publishAt = resolvePublishAt(String(formData.get('publishAt') ?? ''))
  if (!publishAt.ok) return failed(t('invalidPublishDate'))

  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (user === null) redirect(localizedPath(await getLocale(), '/signin'))

  const writePost = async (slug: string) => {
    const row = {
      title: fields.title,
      content: fields.content,
      excerpt: deriveExcerpt(fields.content),
      cover_image: fields.coverImage,
      visibility: fields.visibility,
      slug,
      status: 'published' as const,
      published_at: publishAt.publishedAt,
    }
    if (fields.draftId === null) {
      return await supabase
        .from('posts')
        .insert({ ...row, author_id: user.id })
        .select('id')
        .single()
    }
    return await supabase
      .from('posts')
      .update(row)
      .eq('id', fields.draftId)
      .select('id')
      .single()
  }

  let slug = await resolveUniqueSlug(supabase, fields.title, fields.draftId)
  let written = await writePost(slug)
  if (written.error?.code === UNIQUE_VIOLATION) {
    slug = randomSlugSuffix(slug)
    written = await writePost(slug)
  }
  if (written.error !== null) {
    return failed(t('publishFailed'))
  }

  const topicsError = await syncPostTopics(supabase, written.data.id, fields.topicIds)
  if (topicsError !== null) {
    return failed(t('publishTagsFailed'))
  }

  // El feed (/) y el reader leen de la DB en cada request, pero revalidamos
  // por si alguna de esas rutas termina cacheada en producción.
  revalidatePath('/', 'layout')
  redirect(localizedPath(await getLocale(), `/post/${slug}`))
}

export type DeleteDraftResult = { ok: true } | { ok: false, error: string }

// Borrar un draft desde el dashboard (f18). El núcleo (posts-core) filtra
// status='draft' y la RLS impide tocar posts ajenos: si nada se borró, el
// error es honesto en vez de un éxito fantasma.
export async function deleteDraft (postId: string): Promise<DeleteDraftResult> {
  const t = await getTranslations('errors.posts')
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (user === null) redirect(localizedPath(await getLocale(), '/signin'))

  try {
    const deleted = await deleteDraftRow(supabase, postId)
    if (!deleted) {
      return { ok: false, error: t('deleteNotOwn') }
    }
    revalidatePath('/dashboard')
    return { ok: true }
  } catch {
    return { ok: false, error: t('deleteFailed') }
  }
}

export type ArchivePostResult = { ok: true } | { ok: false, error: string }

// Archivar/desarchivar una story desde el dashboard (f46). Reversible: archivar
// la saca de Published/Drafts hacia Archived (y de los listados públicos),
// desarchivar la devuelve. El núcleo (posts-core) actualiza archived_at y la RLS
// impide tocar posts ajenos: si nada se actualizó, el error es honesto en vez de
// un éxito fantasma (mismo patrón que deleteDraft). Como archivar/desarchivar
// cambia qué hay en los listados públicos, además del dashboard se revalida la
// home (layout) — el patrón de publishPost.
async function setArchived (postId: string, archived: boolean): Promise<ArchivePostResult> {
  const t = await getTranslations('errors.posts')
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (user === null) redirect(localizedPath(await getLocale(), '/signin'))

  try {
    const updated = await setPostArchived(supabase, postId, archived)
    if (!updated) {
      return { ok: false, error: t('archiveNotOwn') }
    }
    revalidatePath('/dashboard')
    revalidatePath('/', 'layout')
    return { ok: true }
  } catch {
    return { ok: false, error: t('archiveFailed') }
  }
}

export async function archivePost (postId: string): Promise<ArchivePostResult> {
  return await setArchived(postId, true)
}

export async function unarchivePost (postId: string): Promise<ArchivePostResult> {
  return await setArchived(postId, false)
}
