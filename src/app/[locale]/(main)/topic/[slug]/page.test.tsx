import { Suspense } from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { getTopicBySlug } from '@/lib/queries/get-topic-by-slug'
import type { Topic } from '@/lib/queries/get-topic-by-slug'
import TopicPage, { generateMetadata } from './page'
import { TopicContent } from './topic-content'
import { TopicSkeleton } from './topic-skeleton'

// La page es un Server Component con un hijo async dentro de <Suspense>
// (no renderizable con RTL): se valida el contrato del árbol devuelto.
// Lo crítico de la f20 es el ORDEN: la existencia se resuelve en el body
// con la query ligera (notFound() antes del primer flush → HTTP 404 real)
// y solo el contenido pesado queda dentro del boundary de streaming.
// Los tests de render del contenido viven en topic-content.test.tsx.
vi.mock('@/lib/supabase/server', () => ({
  createClient: vi.fn(async () => ({})),
}))
vi.mock('@/lib/queries/get-topic-by-slug', () => ({
  getTopicBySlug: vi.fn(),
}))
// notFound() de Next lanza: aquí un sentinel verificable.
vi.mock('next/navigation', () => ({
  notFound: vi.fn(() => {
    throw new Error('NEXT_NOT_FOUND')
  }),
}))

const TOPIC: Topic = {
  id: 'topic-poetry',
  name: 'Poetry',
  slug: 'poetry',
  description: 'Versos, ritmo y la palabra exacta.',
} as Topic

describe('Topic Page (/topic/[slug]) — 404 honesto + streaming', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(getTopicBySlug).mockResolvedValue(TOPIC)
  })

  it('un slug inexistente responde notFound() en el body (sin Suspense por medio)', async () => {
    vi.mocked(getTopicBySlug).mockResolvedValue(null)
    await expect(
      TopicPage({ params: Promise.resolve({ slug: 'no-existe', locale: 'es' }) })
    ).rejects.toThrow('NEXT_NOT_FOUND')
  })

  it('con topic existente streamea el contenido en Suspense con el skeleton del topic', async () => {
    const tree = await TopicPage({ params: Promise.resolve({ slug: 'poetry', locale: 'es' }) })
    expect(tree.type).toBe(Suspense)
    expect(tree.props.fallback.type).toBe(TopicSkeleton)
    expect(tree.props.children.type).toBe(TopicContent)
    expect(tree.props.children.props.slug).toBe('poetry')
  })

  it('generateMetadata usa el nombre y la descripción del topic (query ligera)', async () => {
    const meta = await generateMetadata({ params: Promise.resolve({ slug: 'poetry', locale: 'es' }) })

    expect(meta.title).toEqual({ absolute: 'Poetry — gusblog' })
    expect(meta.description).toBe('Versos, ritmo y la palabra exacta.')
    expect(meta.openGraph?.title).toBe('Poetry')

    vi.mocked(getTopicBySlug).mockResolvedValue(null)
    await expect(
      generateMetadata({ params: Promise.resolve({ slug: 'no-existe', locale: 'es' }) })
    ).resolves.toEqual({ title: { absolute: 'gusblog' } })
  })

  // Regresión del review f57: el canonical debe llevar prefijo de locale
  // (/es/topic/...) y emitir hreflang es/en — el test anterior solo afirmaba
  // que el canonical "contenía" /topic/poetry (matcheaba con y sin prefijo) y
  // enmascaró el bug (0 hreflang en vivo).
  it('canonical localizado (/es) + hreflang es/en en el locale por defecto', async () => {
    const meta = await generateMetadata({ params: Promise.resolve({ slug: 'poetry', locale: 'es' }) })

    expect(meta.alternates?.canonical).toBe('/es/topic/poetry')
    expect(meta.alternates?.languages).toEqual({
      es: '/es/topic/poetry',
      en: '/en/topic/poetry',
    })
  })

  it('canonical localizado (/en) + hreflang es/en cuando el locale es en', async () => {
    const meta = await generateMetadata({ params: Promise.resolve({ slug: 'poetry', locale: 'en' }) })

    expect(meta.alternates?.canonical).toBe('/en/topic/poetry')
    expect(meta.alternates?.languages).toEqual({
      es: '/es/topic/poetry',
      en: '/en/topic/poetry',
    })
  })
})
