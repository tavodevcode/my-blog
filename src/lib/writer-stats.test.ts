import { describe, expect, it } from 'vitest'
import { computeWriterStats, parseDashboardTab, storiesForTab } from './writer-stats'
import type { WriterStory } from './queries/get-writer-stories'

function makeStory (overrides: Partial<WriterStory> & Pick<WriterStory, 'id'>): WriterStory {
  return {
    title: `Story ${overrides.id}`,
    slug: `story-${overrides.id}`,
    status: 'published',
    published_at: '2026-06-01T09:00:00Z',
    updated_at: '2026-06-01T09:00:00Z',
    content: 'palabra '.repeat(100),
    archived_at: null,
    claps: 0,
    bookmarks: 0,
    ...overrides,
  }
}

const STORIES: WriterStory[] = [
  makeStory({ id: 'a', claps: 12, bookmarks: 3, published_at: '2026-06-06T09:00:00Z' }),
  makeStory({ id: 'b', claps: 8, bookmarks: 0, published_at: '2026-06-01T09:00:00Z' }),
  makeStory({
    id: 'c',
    status: 'draft',
    published_at: null,
    updated_at: '2026-06-10T09:00:00Z',
    claps: 0,
    bookmarks: 0,
  }),
  makeStory({
    id: 'd',
    status: 'draft',
    published_at: null,
    updated_at: '2026-06-11T09:00:00Z',
    claps: 0,
    bookmarks: 0,
  }),
]

// Mezcla con archivados (f46): un published archivado y un draft archivado, más
// los activos de STORIES. Sirve para verificar que Published/Drafts/stats
// EXCLUYEN archivados y que Archived los recoge sin importar su status.
const WITH_ARCHIVED: WriterStory[] = [
  ...STORIES,
  makeStory({
    id: 'e',
    status: 'published',
    claps: 5,
    bookmarks: 2,
    published_at: '2026-06-04T09:00:00Z',
    archived_at: '2026-06-08T09:00:00Z',
  }),
  makeStory({
    id: 'f',
    status: 'draft',
    published_at: null,
    updated_at: '2026-06-09T09:00:00Z',
    archived_at: '2026-06-09T10:00:00Z',
  }),
]

describe('computeWriterStats', () => {
  it('agrega published, drafts, archived, claps y bookmarks desde la lista única', () => {
    expect(computeWriterStats(STORIES)).toEqual({
      published: 2,
      drafts: 2,
      archived: 0,
      claps: 20,
      clappedStories: 2,
      bookmarks: 3,
      bookmarkedStories: 1,
    })
  })

  it('los archivados (f46) no cuentan en published/drafts ni inflan claps/bookmarks', () => {
    // 'e' (published, 5 claps, 2 bookmarks) y 'f' (draft) están archivados: ni
    // suben published/drafts ni suman a claps/bookmarks recibidos.
    expect(computeWriterStats(WITH_ARCHIVED)).toEqual({
      published: 2,
      drafts: 2,
      archived: 2,
      claps: 20,
      clappedStories: 2,
      bookmarks: 3,
      bookmarkedStories: 1,
    })
  })

  it('sin stories todo es 0 (estado vacío honesto)', () => {
    expect(computeWriterStats([])).toEqual({
      published: 0,
      drafts: 0,
      archived: 0,
      claps: 0,
      clappedStories: 0,
      bookmarks: 0,
      bookmarkedStories: 0,
    })
  })
})

describe('parseDashboardTab', () => {
  it('reconoce drafts y archived (f46); lo demás cae a published', () => {
    expect(parseDashboardTab('drafts')).toBe('drafts')
    expect(parseDashboardTab('archived')).toBe('archived')
    expect(parseDashboardTab(['drafts', 'published'])).toBe('drafts')
    expect(parseDashboardTab('published')).toBe('published')
    expect(parseDashboardTab('nope')).toBe('published')
    expect(parseDashboardTab(undefined)).toBe('published')
  })
})

describe('storiesForTab', () => {
  it('published: solo published activos, del publicado más reciente al más antiguo', () => {
    expect(storiesForTab(STORIES, 'published').map((story) => story.id)).toEqual(['a', 'b'])
  })

  it('drafts: solo drafts activos, del último editado al más antiguo', () => {
    expect(storiesForTab(STORIES, 'drafts').map((story) => story.id)).toEqual(['d', 'c'])
  })

  it('published/drafts EXCLUYEN archivados (f46)', () => {
    // 'e' (published archivado) no sale en published; 'f' (draft archivado) no en drafts.
    expect(storiesForTab(WITH_ARCHIVED, 'published').map((story) => story.id)).toEqual(['a', 'b'])
    expect(storiesForTab(WITH_ARCHIVED, 'drafts').map((story) => story.id)).toEqual(['d', 'c'])
  })

  it('archived: todo lo archivado (published o draft), del archivado más reciente al más antiguo', () => {
    // 'f' archivado a las 10:00 va antes que 'e' archivado el día anterior.
    expect(storiesForTab(WITH_ARCHIVED, 'archived').map((story) => story.id)).toEqual(['f', 'e'])
  })

  it('archived vacío cuando no hay archivados', () => {
    expect(storiesForTab(STORIES, 'archived')).toEqual([])
  })

  it('no muta la lista original', () => {
    const ids = STORIES.map((story) => story.id)
    storiesForTab(STORIES, 'published')
    expect(STORIES.map((story) => story.id)).toEqual(ids)
  })
})
