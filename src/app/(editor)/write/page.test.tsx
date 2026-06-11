import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { getSessionProfile } from '@/lib/queries/get-session-profile'
import { getTopics } from '@/lib/queries/get-topics'
import type { SessionProfile } from '@/lib/queries/get-session-profile'
import WritePage from './page'

// Server Component: se mockea la capa de datos (patrón del test de la Home)
// más el listado de ilustraciones del filesystem y el redirect de Next.
vi.mock('@/lib/supabase/server', () => ({
  createClient: vi.fn(async () => ({})),
}))
vi.mock('@/lib/queries/get-session-profile', () => ({
  getSessionProfile: vi.fn(),
}))
vi.mock('@/lib/queries/get-topics', () => ({
  getTopics: vi.fn(),
}))
const { readdirMock } = vi.hoisted(() => ({
  readdirMock: vi.fn(async () => [
    'generated-1781129325239.png',
    'generated-1781129667390.png',
    'paper-grain.png',
  ]),
}))
vi.mock('node:fs/promises', () => ({
  readdir: readdirMock,
  default: { readdir: readdirMock },
}))
// Las server actions del editor no se ejecutan en este test, pero el módulo
// importa next/cache vía WriteEditor → lib/actions/posts: se aísla.
vi.mock('@/lib/actions/posts', () => ({
  saveDraft: vi.fn(),
  publishPost: vi.fn(),
}))

const { redirectMock } = vi.hoisted(() => ({
  redirectMock: vi.fn((destination: string) => {
    throw new Error(`redirect:${destination}`)
  }),
}))
vi.mock('next/navigation', () => ({
  redirect: redirectMock,
}))

const PROFILE: SessionProfile = {
  id: '00000000-0000-4000-a000-000000000001',
  username: 'mayalinde',
  name: 'Maya Linde',
  avatar_url: '/images/generated-1781140626268.png',
}

describe('/write (page)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('sin sesión redirige a /signin (cinturón además del middleware f8)', async () => {
    vi.mocked(getSessionProfile).mockResolvedValue(null)
    await expect(WritePage()).rejects.toThrow('redirect:/signin')
    expect(redirectMock).toHaveBeenCalledWith('/signin')
  })

  it('con sesión renderiza el editor con los topics reales y las covers generated-*', async () => {
    vi.mocked(getSessionProfile).mockResolvedValue(PROFILE)
    vi.mocked(getTopics).mockResolvedValue([
      { id: '00000000-0000-4000-a000-000000000002', name: 'Essays', slug: 'essays', description: 'x' },
    ])

    render(await WritePage())

    expect(screen.getByRole('form', { name: 'Write a story' })).toBeInTheDocument()
    expect(screen.getByRole('img', { name: 'Maya Linde' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Add tag' })).toBeInTheDocument()

    // El selector de covers ofrece solo las generated-*.png (no la textura).
    const user = userEvent.setup()
    await user.click(screen.getByRole('button', { name: /Add a cover image/ }))
    expect(screen.getAllByRole('button', { name: /^Use cover generated-/ })).toHaveLength(2)
    expect(screen.queryByRole('button', { name: /paper-grain/ })).toBeNull()
  })
})
