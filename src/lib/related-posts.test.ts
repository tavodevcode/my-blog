import { describe, expect, it } from 'vitest'
import { selectRelatedPosts } from './related-posts'

function posts (...slugs: string[]) {
  return slugs.map((slug) => ({ slug }))
}

describe('selectRelatedPosts', () => {
  it('prioriza los posts del topic excluyendo el actual y corta en 3', () => {
    const topic = posts('actual', 'a', 'b', 'c', 'd')
    const feed = posts('x', 'y', 'z')
    expect(selectRelatedPosts(topic, feed, 'actual').map((p) => p.slug)).toEqual([
      'a', 'b', 'c',
    ])
  })

  it('completa con el feed cuando el topic no llega a 3, sin duplicar', () => {
    const topic = posts('actual', 'a')
    const feed = posts('a', 'actual', 'x', 'y')
    expect(selectRelatedPosts(topic, feed, 'actual').map((p) => p.slug)).toEqual([
      'a', 'x', 'y',
    ])
  })

  it('excluye el post actual también cuando solo viene del feed', () => {
    const feed = posts('actual', 'x', 'y', 'z')
    expect(selectRelatedPosts([], feed, 'actual').map((p) => p.slug)).toEqual([
      'x', 'y', 'z',
    ])
  })

  it('devuelve menos de 3 si no hay candidatos suficientes', () => {
    const topic = posts('actual', 'a')
    expect(selectRelatedPosts(topic, [], 'actual').map((p) => p.slug)).toEqual(['a'])
    expect(selectRelatedPosts([], [], 'actual')).toEqual([])
  })

  it('respeta un count distinto del default', () => {
    const feed = posts('x', 'y', 'z')
    expect(selectRelatedPosts([], feed, 'actual', 2)).toHaveLength(2)
  })
})
