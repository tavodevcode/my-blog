import { afterAll, beforeAll, describe, expect, it } from 'vitest'

import {
  createAnonClient,
  createIntTestUser,
  deleteIntTestUser,
  type IntTestUser,
} from '@/lib/supabase/int-test-helpers'
import { getDraftForEdit } from './get-draft-for-edit'

// /write?draft= (f18): solo carga drafts PROPIOS; todo lo demás es null
// (la page responde notFound). Usuarios desechables, sin tocar el seed.

describe('getDraftForEdit (integración, stack local)', () => {
  const anon = createAnonClient()
  let owner: IntTestUser
  let intruder: IntTestUser
  let draftId: string
  let publishedId: string
  let unlistedDraftId: string
  let topicId: string

  beforeAll(async () => {
    owner = await createIntTestUser('int-edit-owner')
    intruder = await createIntTestUser('int-edit-intruder')

    const { data: topic } = await anon.from('topics').select('id').eq('slug', 'craft').single()
    topicId = topic!.id

    const tag = owner.id.slice(0, 8)
    const { data, error } = await owner.client
      .from('posts')
      .insert([
        // visibility explícito en TODAS las filas: un insert por lotes de
        // PostgREST con keys mixtas rellena las ausentes con NULL (no con el
        // DEFAULT), lo que rompería el not-null de la columna.
        {
          author_id: owner.id,
          title: 'Borrador editable',
          slug: `int-edit-draft-${tag}`,
          content: 'El borrador que se reabre en el editor.',
          cover_image: '/images/generated-1781129667390.png',
          status: 'draft',
          visibility: 'public',
        },
        {
          author_id: owner.id,
          title: 'Published no editable por URL',
          slug: `int-edit-published-${tag}`,
          content: 'palabra '.repeat(30),
          status: 'published',
          published_at: '2026-06-01T09:00:00Z',
          visibility: 'public',
        },
        {
          author_id: owner.id,
          title: 'Borrador no listado',
          slug: `int-edit-unlisted-${tag}`,
          content: 'Solo por link.',
          status: 'draft',
          visibility: 'unlisted',
        },
      ])
      .select('id, slug')
    expect(error).toBeNull()
    draftId = data!.find((post) => post.slug.startsWith('int-edit-draft'))!.id
    publishedId = data!.find((post) => post.slug.startsWith('int-edit-published'))!.id
    unlistedDraftId = data!.find((post) => post.slug.startsWith('int-edit-unlisted'))!.id

    const { error: topicError } = await owner.client
      .from('post_topics')
      .insert({ post_id: draftId, topic_id: topicId })
    expect(topicError).toBeNull()
  })

  afterAll(async () => {
    await deleteIntTestUser(intruder.id)
    await deleteIntTestUser(owner.id)
  })

  it('devuelve el draft propio con título, cuerpo, cover, visibility y topics para precargar el editor', async () => {
    const draft = await getDraftForEdit(owner.client, draftId)
    expect(draft).not.toBeNull()
    expect(draft!.title).toBe('Borrador editable')
    expect(draft!.content).toBe('El borrador que se reabre en el editor.')
    expect(draft!.cover_image).toBe('/images/generated-1781129667390.png')
    expect(draft!.visibility).toBe('public')
    expect(draft!.topics.map((topic) => topic.id)).toEqual([topicId])
  })

  it('un draft unlisted (f40) devuelve visibility=unlisted para precargar el radio', async () => {
    const draft = await getDraftForEdit(owner.client, unlistedDraftId)
    expect(draft).not.toBeNull()
    expect(draft!.visibility).toBe('unlisted')
  })

  it('un draft ajeno es null (RLS + filtro de autor): el intruso no puede abrirlo', async () => {
    expect(await getDraftForEdit(intruder.client, draftId)).toBeNull()
  })

  it('un post published propio es null: por URL solo se editan drafts', async () => {
    expect(await getDraftForEdit(owner.client, publishedId)).toBeNull()
  })

  it('sin sesión, un id inexistente o un id malformado son null (sin error 22P02)', async () => {
    expect(await getDraftForEdit(anon, draftId)).toBeNull()
    expect(
      await getDraftForEdit(owner.client, '00000000-0000-4000-a000-000000000000')
    ).toBeNull()
    expect(await getDraftForEdit(owner.client, 'no-es-un-uuid')).toBeNull()
  })
})
