import { describe, expect, it } from 'vitest'

import { createAnonClient, SEED_USER_EMAILS } from '@/lib/supabase/int-test-helpers'

import { getAuthorStats } from './get-author-stats'
import { getAuthorsDirectory } from './get-authors-directory'

// Contra el stack local real. Asserts robustos (≥, conteos calculados con
// queries independientes): los E2E crean usuarios y publican posts/claps,
// así que nada de igualdades frágiles con el seed.

describe('getAuthorsDirectory', () => {
  const anon = createAnonClient()

  it('lista todos los profiles: al menos los 6 autores del seed', async () => {
    const authors = await getAuthorsDirectory(anon)
    const usernames = authors.map((author) => author.username)

    expect(authors.length).toBeGreaterThanOrEqual(SEED_USER_EMAILS.length)
    for (const username of ['mayalinde', 'eliasvera', 'junokade', 'irisokafor', 'tomasrey', 'saralowe']) {
      expect(usernames).toContain(username)
    }
  })

  it('stories es el conteo real de posts published (los drafts no cuentan)', async () => {
    // junokade tiene un draft en el seed ('borrador-poemas-del-puerto') que
    // NO debe contar. El esperado se calcula con una query independiente.
    const authors = await getAuthorsDirectory(anon)
    const juno = authors.find((author) => author.username === 'junokade')
    expect(juno).toBeDefined()

    const { count, error } = await anon
      .from('posts')
      .select('id', { count: 'exact', head: true })
      .eq('author_id', juno!.id)
      .eq('status', 'published')
    expect(error).toBeNull()
    expect(juno!.stories).toBe(count ?? 0)
    expect(juno!.stories).toBeGreaterThanOrEqual(4)
  })

  it('claps coincide con getAuthorStats (mismos números que el perfil, f12)', async () => {
    const authors = await getAuthorsDirectory(anon)
    const maya = authors.find((author) => author.username === 'mayalinde')
    expect(maya).toBeDefined()

    const stats = await getAuthorStats(anon, maya!.id)
    expect(maya!.claps).toBe(stats.claps)
    expect(maya!.stories).toBe(stats.stories)
    // El seed reparte claps sobre posts de mayalinde.
    expect(maya!.claps).toBeGreaterThanOrEqual(1)
  })

  it('ordena por stories desc con desempate alfabético por nombre', async () => {
    const authors = await getAuthorsDirectory(anon)
    expect(authors.length).toBeGreaterThanOrEqual(2)

    for (let i = 1; i < authors.length; i++) {
      const prev = authors[i - 1]
      const next = authors[i]
      expect(
        prev.stories > next.stories ||
        (prev.stories === next.stories && prev.name.localeCompare(next.name) <= 0)
      ).toBe(true)
    }
  })

  it('incluye los campos de la card: bio y avatar de los autores del seed', async () => {
    const authors = await getAuthorsDirectory(anon)
    const maya = authors.find((author) => author.username === 'mayalinde')
    expect(maya?.name).toBe('Maya Linde')
    expect(maya?.bio).toBeTruthy()
    expect(maya?.avatar_url).toMatch(/^\/images\//)
  })
})
