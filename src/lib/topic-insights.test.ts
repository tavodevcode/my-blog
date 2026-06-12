import { describe, expect, it } from 'vitest'

import { countTopicStats, selectRelatedTopics, splitTopicSpotlight } from './topic-insights'

function post (username: string, topics: string[], clapTotal = 0, publishedAt: string | null = '2026-06-01') {
  return {
    author: { username },
    topics: topics.map((slug) => ({ slug, name: slug[0].toUpperCase() + slug.slice(1) })),
    clapTotal,
    published_at: publishedAt,
  }
}

describe('countTopicStats', () => {
  it('cuenta stories y writers distintos (un autor con varios posts cuenta una vez)', () => {
    const stats = countTopicStats([
      post('maya', ['poetry']),
      post('maya', ['poetry']),
      post('juno', ['poetry']),
    ])
    expect(stats).toEqual({ stories: 3, writers: 2 })
  })

  it('sin posts devuelve ceros (sin stats inventadas)', () => {
    expect(countTopicStats([])).toEqual({ stories: 0, writers: 0 })
  })
})

describe('selectRelatedTopics', () => {
  it('ordena por co-ocurrencia desc y excluye el topic actual', () => {
    const related = selectRelatedTopics(
      [
        post('a', ['poetry', 'craft']),
        post('b', ['poetry', 'craft']),
        post('c', ['poetry', 'essays']),
      ],
      'poetry'
    )
    expect(related.map((topic) => topic.slug)).toEqual(['craft', 'essays'])
  })

  it('desempata alfabéticamente por nombre y respeta el límite de 4', () => {
    const related = selectRelatedTopics(
      [post('a', ['poetry', 'travel', 'essays', 'craft', 'memoir', 'nature'])],
      'poetry'
    )
    expect(related.map((topic) => topic.slug)).toEqual(['craft', 'essays', 'memoir', 'nature'])
  })

  it('sin co-ocurrencias devuelve vacío (la fila RELATED se omite)', () => {
    expect(selectRelatedTopics([post('a', ['poetry'])], 'poetry')).toEqual([])
  })
})

describe('splitTopicSpotlight', () => {
  it('featured = más claps; trending = el resto por claps desc sin duplicarlo', () => {
    const posts = [
      { slug: 'c', clapTotal: 2, published_at: '2026-03-01' },
      { slug: 'a', clapTotal: 20, published_at: '2026-01-01' },
      { slug: 'b', clapTotal: 5, published_at: '2026-02-01' },
    ]
    const { featured, trending } = splitTopicSpotlight(posts)
    expect(featured?.slug).toBe('a')
    expect(trending.map((p) => p.slug)).toEqual(['b', 'c'])
  })

  it('empata por published_at desc (Trending coherente con claps en cero)', () => {
    const posts = [
      { slug: 'viejo', clapTotal: 0, published_at: '2026-01-01' },
      { slug: 'nuevo', clapTotal: 0, published_at: '2026-05-01' },
      { slug: 'sin-fecha', clapTotal: 0, published_at: null },
    ]
    const { featured, trending } = splitTopicSpotlight(posts)
    expect(featured?.slug).toBe('nuevo')
    expect(trending.map((p) => p.slug)).toEqual(['viejo', 'sin-fecha'])
  })

  it('sin posts no hay featured ni trending (sin estados rotos)', () => {
    expect(splitTopicSpotlight([])).toEqual({ featured: null, trending: [] })
  })
})
