import { afterAll, beforeAll, describe, expect, it } from 'vitest'

import { toggleBookmarkRow } from '@/lib/actions/engagement-core'
import {
  createAnonClient,
  createIntTestUser,
  deleteIntTestUser,
  type IntTestUser,
} from '@/lib/supabase/int-test-helpers'
import { getLibraryBookmarks } from './get-library-bookmarks'

// Usuario desechable propio: sus bookmarks no chocan con otros int/e2e y el
// afterAll los limpia en cascada (junto con su post draft).

const OLDER_SLUG = 'el-rio-recuerda'
const NEWER_SLUG = 'doce-horas-en-un-tren-nocturno'

describe('getLibraryBookmarks (integración, stack local)', () => {
  const anon = createAnonClient()
  let user: IntTestUser
  let olderId: string
  let newerId: string

  beforeAll(async () => {
    user = await createIntTestUser('int-library')
    const { data, error } = await anon
      .from('posts')
      .select('id, slug')
      .in('slug', [OLDER_SLUG, NEWER_SLUG])
    expect(error).toBeNull()
    olderId = data!.find((post) => post.slug === OLDER_SLUG)!.id
    newerId = data!.find((post) => post.slug === NEWER_SLUG)!.id

    // Un draft propio bookmarkeado: no debe aparecer (solo published).
    const { data: draft, error: draftError } = await user.client
      .from('posts')
      .insert({
        author_id: user.id,
        title: 'Borrador guardado',
        slug: `int-library-draft-${user.id.slice(0, 8)}`,
        content: 'palabra '.repeat(40),
        status: 'draft',
      })
      .select('id')
      .single()
    expect(draftError).toBeNull()

    // Orden de guardado: older primero, newer después (saved_at desc invierte).
    await toggleBookmarkRow(user.client, olderId, user.id)
    await toggleBookmarkRow(user.client, newerId, user.id)
    await toggleBookmarkRow(user.client, draft!.id, user.id)
  })

  afterAll(async () => {
    await deleteIntTestUser(user.id)
  })

  it('anónimo devuelve [] sin error (la biblioteca es privada)', async () => {
    expect(await getLibraryBookmarks(anon)).toEqual([])
  })

  it('devuelve solo posts published del usuario, del guardado más reciente al más antiguo', async () => {
    const bookmarks = await getLibraryBookmarks(user.client)
    expect(bookmarks.map((bookmark) => bookmark.post.slug)).toEqual([NEWER_SLUG, OLDER_SLUG])
  })

  it('cada bookmark trae saved_at y el resumen de card del post (autor + topics + content)', async () => {
    const bookmarks = await getLibraryBookmarks(user.client)
    const saved = bookmarks.find((bookmark) => bookmark.post.slug === OLDER_SLUG)!
    expect(new Date(saved.saved_at).getTime()).not.toBeNaN()
    expect(saved.post.title).toBe('El río recuerda')
    expect(saved.post.author.name).toBe('Maya Linde')
    expect(saved.post.topics.map((topic) => topic.slug)).toContain('nature')
    expect(saved.post.content.length).toBeGreaterThan(0)
  })

  it('quitar el bookmark lo saca de la biblioteca (coherente con el toggle de la f11)', async () => {
    await toggleBookmarkRow(user.client, newerId, user.id)
    const bookmarks = await getLibraryBookmarks(user.client)
    expect(bookmarks.map((bookmark) => bookmark.post.slug)).toEqual([OLDER_SLUG])
    // Lo restauramos para que el resto de asserts del archivo no dependan del orden.
    await toggleBookmarkRow(user.client, newerId, user.id)
  })
})
