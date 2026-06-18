import { describe, expect, it } from 'vitest'

import { absoluteUrl } from '@/lib/site'
import { buildArticleJsonLd } from './article-json-ld'

const base = {
  title: 'On Quiet Mornings',
  slug: 'on-quiet-mornings',
  excerpt: 'A short meditation on slow starts.',
  coverImage: '/images/cover.png',
  publishedAt: '2026-01-02T08:00:00.000Z',
  author: { name: 'Ada Wren', username: 'ada' },
  locale: 'es',
}

describe('buildArticleJsonLd', () => {
  it('produce un schema.org Article con los campos base', () => {
    const jsonLd = buildArticleJsonLd(base)

    expect(jsonLd['@context']).toBe('https://schema.org')
    expect(jsonLd['@type']).toBe('Article')
    expect(jsonLd.headline).toBe('On Quiet Mornings')
    expect(jsonLd.description).toBe('A short meditation on slow starts.')
    expect(jsonLd.datePublished).toBe('2026-01-02T08:00:00.000Z')
  })

  it('incluye inLanguage con el locale activo (i18n f57)', () => {
    expect(buildArticleJsonLd(base).inLanguage).toBe('es')
    expect(buildArticleJsonLd({ ...base, locale: 'en' }).inLanguage).toBe('en')
  })

  it('hace absolutas la imagen y la URL del autor', () => {
    const jsonLd = buildArticleJsonLd(base)

    expect(jsonLd.image).toBe(absoluteUrl('/images/cover.png'))
    expect(jsonLd.author.url).toBe(absoluteUrl('/author/ada'))
    expect(jsonLd.mainEntityOfPage['@id']).toBe(absoluteUrl('/post/on-quiet-mornings'))
  })

  it('omite description/image/datePublished cuando son null', () => {
    const jsonLd = buildArticleJsonLd({
      ...base,
      excerpt: null,
      coverImage: null,
      publishedAt: null,
    })

    expect(jsonLd.description).toBeUndefined()
    expect(jsonLd.image).toBeUndefined()
    expect(jsonLd.datePublished).toBeUndefined()
  })

  it('serializa a JSON sin claves undefined', () => {
    const jsonLd = buildArticleJsonLd({ ...base, excerpt: null })
    const serialized = JSON.stringify(jsonLd)

    expect(serialized).not.toContain('description')
    expect(() => JSON.parse(serialized)).not.toThrow()
  })
})
