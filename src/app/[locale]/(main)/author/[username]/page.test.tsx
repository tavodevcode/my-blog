import { Suspense } from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { getAuthorByUsername } from '@/lib/queries/get-author-by-username'
import type { Author } from '@/lib/queries/get-author-by-username'
import AuthorPage, { generateMetadata } from './page'
import { AuthorProfileContent } from './profile-content'
import { AuthorProfileSkeleton } from './profile-skeleton'

// La page es un Server Component con un hijo async dentro de <Suspense>
// (no renderizable con RTL): se valida el contrato del árbol devuelto.
// Lo crítico de la f20 es el ORDEN: la existencia se resuelve en el body
// (notFound() antes del primer flush → HTTP 404 real) y solo el contenido
// pesado queda dentro del boundary de streaming.
vi.mock('@/lib/supabase/server', () => ({
  createClient: vi.fn(async () => ({})),
}))
vi.mock('@/lib/queries/get-author-by-username', () => ({
  getAuthorByUsername: vi.fn(),
}))
// notFound() de Next lanza: aquí un sentinel verificable.
vi.mock('next/navigation', () => ({
  notFound: vi.fn(() => {
    throw new Error('NEXT_NOT_FOUND')
  }),
}))

const AUTHOR = {
  id: '00000000-0000-4000-a000-000000000001',
  username: 'mayalinde',
  name: 'Maya Linde',
  bio: 'Escribe despacio.',
  avatar_url: '/images/generated-1781140626268.png',
  created_at: '2025-11-02T09:00:00Z',
} as Author

describe('Author Page (/author/[username]) — 404 honesto + streaming', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(getAuthorByUsername).mockResolvedValue(AUTHOR)
  })

  it('un username inexistente responde notFound() en el body (sin Suspense por medio)', async () => {
    vi.mocked(getAuthorByUsername).mockResolvedValue(null)
    await expect(
      AuthorPage({ params: Promise.resolve({ username: 'no-existe', locale: 'es' }) })
    ).rejects.toThrow('NEXT_NOT_FOUND')
  })

  it('con autor existente streamea el contenido en Suspense con el skeleton del perfil', async () => {
    const tree = await AuthorPage({ params: Promise.resolve({ username: 'mayalinde', locale: 'es' }) })
    expect(tree.type).toBe(Suspense)
    expect(tree.props.fallback.type).toBe(AuthorProfileSkeleton)
    expect(tree.props.children.type).toBe(AuthorProfileContent)
    // El autor ya resuelto viaja al contenido: no se re-consulta la existencia.
    expect(tree.props.children.props.author).toEqual(AUTHOR)
  })

  // Regresión del review f57: el author no afirmaba `alternates` y por eso el
  // gate no detectó que emitía 0 hreflang y un canonical sin prefijo de locale.
  it('generateMetadata usa el nombre y la bio del autor (query ligera)', async () => {
    const meta = await generateMetadata({ params: Promise.resolve({ username: 'mayalinde', locale: 'es' }) })

    expect(meta.title).toEqual({ absolute: 'Maya Linde — gusblog' })
    expect(meta.description).toBe('Escribe despacio.')
    expect(meta.openGraph?.title).toBe('Maya Linde')

    vi.mocked(getAuthorByUsername).mockResolvedValue(null)
    await expect(
      generateMetadata({ params: Promise.resolve({ username: 'no-existe', locale: 'es' }) })
    ).resolves.toEqual({ title: { absolute: 'gusblog' } })
  })

  it('canonical localizado (/es) + hreflang es/en en el locale por defecto', async () => {
    const meta = await generateMetadata({ params: Promise.resolve({ username: 'mayalinde', locale: 'es' }) })

    expect(meta.alternates?.canonical).toBe('/es/author/mayalinde')
    expect(meta.alternates?.languages).toEqual({
      es: '/es/author/mayalinde',
      en: '/en/author/mayalinde',
    })
  })

  it('canonical localizado (/en) + hreflang es/en cuando el locale es en', async () => {
    const meta = await generateMetadata({ params: Promise.resolve({ username: 'mayalinde', locale: 'en' }) })

    expect(meta.alternates?.canonical).toBe('/en/author/mayalinde')
    expect(meta.alternates?.languages).toEqual({
      es: '/es/author/mayalinde',
      en: '/en/author/mayalinde',
    })
  })
})
