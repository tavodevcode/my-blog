import { describe, expect, it } from 'vitest'
import { writerStoryMeta } from './story-meta'
import type { WriterStory } from './queries/get-writer-stories'

const NOW = new Date('2026-06-12T10:00:00Z')

function makeStory (overrides: Partial<WriterStory>): WriterStory {
  return {
    id: 'story-1',
    title: 'Una historia',
    slug: 'una-historia',
    status: 'published',
    published_at: '2026-06-06T09:00:00Z',
    updated_at: '2026-06-06T09:00:00Z',
    content: 'palabra '.repeat(412),
    archived_at: null,
    claps: 12,
    bookmarks: 3,
    ...overrides,
  }
}

describe('writerStoryMeta', () => {
  it('published: fecha + claps + bookmarks reales con separador del frame', () => {
    expect(writerStoryMeta(makeStory({}), NOW)).toBe('Published · Jun 6 · 12 claps · 3 bookmarks')
  })

  it('published con counts 1 va en singular', () => {
    expect(writerStoryMeta(makeStory({ claps: 1, bookmarks: 1 }), NOW)).toBe(
      'Published · Jun 6 · 1 clap · 1 bookmark'
    )
  })

  it('draft: edited relativo + words + min read calculados del content', () => {
    const draft = makeStory({
      status: 'draft',
      published_at: null,
      updated_at: '2026-06-11T22:00:00Z',
    })
    // 412 palabras a 220 wpm → ~2 min.
    expect(writerStoryMeta(draft, NOW)).toBe('Draft · edited yesterday · 412 words · ~2 min read')
  })

  it('draft de 1 palabra va en singular y nunca baja de ~1 min', () => {
    const draft = makeStory({
      status: 'draft',
      published_at: null,
      updated_at: '2026-06-12T09:00:00Z',
      content: 'palabra',
    })
    expect(writerStoryMeta(draft, NOW)).toBe('Draft · edited today · 1 word · ~1 min read')
  })
})
