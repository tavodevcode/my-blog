import { afterAll, beforeAll, describe, expect, it } from 'vitest'

import { toggleBookmarkRow } from '@/lib/actions/engagement-core'
import {
  createAnonClient,
  createIntTestUser,
  deleteIntTestUser,
  type IntTestUser,
} from '@/lib/supabase/int-test-helpers'
import { computeWriterStats } from '@/lib/writer-stats'
import { getWriterStories } from './get-writer-stories'

// Datos del dashboard (f18) con usuarios desechables: un autor con 2
// published + 1 draft y un lector que aplaude y guarda. Así los counts son
// exactos sin depender del seed ni de runs e2e previos, y el afterAll lo
// limpia todo en cascada (re-ejecutable sin db:reset).

describe('getWriterStories (integración, stack local)', () => {
  const anon = createAnonClient()
  let author: IntTestUser
  let reader: IntTestUser
  let clappedId: string
  let quietId: string

  beforeAll(async () => {
    author = await createIntTestUser('int-dash-author')
    reader = await createIntTestUser('int-dash-reader')
    const tag = author.id.slice(0, 8)

    const { data, error } = await author.client
      .from('posts')
      .insert([
        {
          author_id: author.id,
          title: 'Published con claps',
          slug: `int-dash-clapped-${tag}`,
          content: 'palabra '.repeat(440),
          status: 'published',
          published_at: '2026-06-06T09:00:00Z',
        },
        {
          author_id: author.id,
          title: 'Published silencioso',
          slug: `int-dash-quiet-${tag}`,
          content: 'palabra '.repeat(220),
          status: 'published',
          published_at: '2026-06-01T09:00:00Z',
        },
        {
          author_id: author.id,
          title: 'Borrador en curso',
          slug: `int-dash-draft-${tag}`,
          content: 'palabra '.repeat(100),
          status: 'draft',
        },
      ])
      .select('id, slug')
    expect(error).toBeNull()
    clappedId = data!.find((post) => post.slug.startsWith('int-dash-clapped'))!.id
    quietId = data!.find((post) => post.slug.startsWith('int-dash-quiet'))!.id

    // Engagement REAL de otro usuario: 5 claps y 1 bookmark en el primero,
    // 1 bookmark más en el segundo.
    const { error: clapError } = await reader.client
      .from('claps')
      .insert({ post_id: clappedId, user_id: reader.id, count: 5 })
    expect(clapError).toBeNull()
    await toggleBookmarkRow(reader.client, clappedId, reader.id)
    await toggleBookmarkRow(reader.client, quietId, reader.id)
  })

  afterAll(async () => {
    await deleteIntTestUser(reader.id)
    await deleteIntTestUser(author.id)
  })

  it('anónimo devuelve [] sin error (el dashboard es privado)', async () => {
    expect(await getWriterStories(anon)).toEqual([])
  })

  it('lista TODAS las stories del autor (published + drafts) con claps y bookmarks reales', async () => {
    const stories = await getWriterStories(author.client)
    expect(stories).toHaveLength(3)

    const clapped = stories.find((story) => story.id === clappedId)!
    expect(clapped.status).toBe('published')
    expect(clapped.claps).toBe(5)
    expect(clapped.bookmarks).toBe(1)
    expect(clapped.published_at).not.toBeNull()
    expect(clapped.content.length).toBeGreaterThan(0)

    const quiet = stories.find((story) => story.id === quietId)!
    expect(quiet.claps).toBe(0)
    expect(quiet.bookmarks).toBe(1)

    const draft = stories.find((story) => story.status === 'draft')!
    expect(draft.published_at).toBeNull()
    expect(draft.claps).toBe(0)
    expect(draft.bookmarks).toBe(0)
    expect(new Date(draft.updated_at).getTime()).not.toBeNaN()
  })

  it('las stats agregadas del dashboard salen consistentes de la misma lista', async () => {
    const stats = computeWriterStats(await getWriterStories(author.client))
    expect(stats).toEqual({
      published: 2,
      drafts: 1,
      archived: 0,
      claps: 5,
      clappedStories: 1,
      bookmarks: 2,
      bookmarkedStories: 2,
    })
  })

  it('otro usuario NO ve los drafts ni los bookmarks recibidos del autor', async () => {
    // El lector (que bookmarkeó los posts del autor) consulta SU dashboard:
    // sin posts propios, lista vacía — la RPC no filtra bookmarks ajenos.
    expect(await getWriterStories(reader.client)).toEqual([])
  })

  it('la RPC de bookmarks recibidos no es ejecutable sin sesión (privacidad)', async () => {
    const { error } = await anon.rpc('get_my_bookmark_counts')
    expect(error).not.toBeNull()
  })
})
