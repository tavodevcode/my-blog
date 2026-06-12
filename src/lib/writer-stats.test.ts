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

describe('computeWriterStats', () => {
  it('agrega published, drafts, claps y bookmarks desde la lista única', () => {
    expect(computeWriterStats(STORIES)).toEqual({
      published: 2,
      drafts: 2,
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
      claps: 0,
      clappedStories: 0,
      bookmarks: 0,
      bookmarkedStories: 0,
    })
  })
})

describe('parseDashboardTab', () => {
  it('solo "drafts" activa el tab de drafts; lo demás cae a published', () => {
    expect(parseDashboardTab('drafts')).toBe('drafts')
    expect(parseDashboardTab(['drafts', 'published'])).toBe('drafts')
    expect(parseDashboardTab('published')).toBe('published')
    expect(parseDashboardTab('archived')).toBe('published')
    expect(parseDashboardTab(undefined)).toBe('published')
  })
})

describe('storiesForTab', () => {
  it('published: solo published, del publicado más reciente al más antiguo', () => {
    expect(storiesForTab(STORIES, 'published').map((story) => story.id)).toEqual(['a', 'b'])
  })

  it('drafts: solo drafts, del último editado al más antiguo', () => {
    expect(storiesForTab(STORIES, 'drafts').map((story) => story.id)).toEqual(['d', 'c'])
  })

  it('no muta la lista original', () => {
    const ids = STORIES.map((story) => story.id)
    storiesForTab(STORIES, 'published')
    expect(STORIES.map((story) => story.id)).toEqual(ids)
  })
})
