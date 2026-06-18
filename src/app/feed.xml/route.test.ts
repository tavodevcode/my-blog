import { describe, expect, it, vi } from 'vitest'
import { redirect } from 'next/navigation'
import { GET } from './route'

// El /feed.xml raíz (feature 57) ya no renderiza XML: redirige al feed del
// locale por defecto (/es/feed.xml). El feed real por locale vive en
// src/app/[locale]/feed.xml/route.ts (ver su test). Aquí solo verificamos que
// el handler delega en redirect() con el destino correcto.
vi.mock('next/navigation', () => ({
  redirect: vi.fn(),
}))

const mockedRedirect = vi.mocked(redirect)

describe('GET /feed.xml (raíz)', () => {
  it('redirige al feed del locale por defecto (/es/feed.xml)', () => {
    GET()
    expect(mockedRedirect).toHaveBeenCalledWith('/es/feed.xml')
  })
})
