import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { renderWithIntl } from '@/test/render-intl'
import { getDraftForEdit } from '@/lib/queries/get-draft-for-edit'
import { getSessionProfile } from '@/lib/queries/get-session-profile'
import { getTopics } from '@/lib/queries/get-topics'
import type { DraftForEdit } from '@/lib/queries/get-draft-for-edit'
import type { SessionProfile } from '@/lib/queries/get-session-profile'
import WritePage from './page'

// Server Component: se mockea la capa de datos (patrón del test de la Home)
// más el listado de ilustraciones del filesystem y el redirect de Next.
vi.mock('@/lib/supabase/server', () => ({
  createClient: vi.fn(async () => ({})),
}))
// El cover picker (client) crea un cliente @supabase/ssr del navegador al subir;
// no se ejerce aquí, pero el import debe resolverse en jsdom.
vi.mock('@/lib/supabase/client', () => ({
  createClient: vi.fn(() => ({})),
}))
vi.mock('@/lib/queries/get-session-profile', () => ({
  getSessionProfile: vi.fn(),
}))
vi.mock('@/lib/queries/get-topics', () => ({
  getTopics: vi.fn(),
}))
vi.mock('@/lib/queries/get-draft-for-edit', () => ({
  getDraftForEdit: vi.fn(),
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

const { redirectMock, notFoundMock } = vi.hoisted(() => ({
  redirectMock: vi.fn((destination: string) => {
    throw new Error(`redirect:${destination}`)
  }),
  notFoundMock: vi.fn(() => {
    throw new Error('NEXT_NOT_FOUND')
  }),
}))
vi.mock('next/navigation', () => ({
  redirect: redirectMock,
  notFound: notFoundMock,
}))

const PROFILE: SessionProfile = {
  id: '00000000-0000-4000-a000-000000000001',
  username: 'mayalinde',
  name: 'Maya Linde',
  avatar_url: '/images/generated-1781140626268.png',
}

function pageProps (params: { draft?: string } = {}) {
  return { searchParams: Promise.resolve(params) }
}

describe('/write (page)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('sin sesión redirige a /signin (cinturón además del middleware f8)', async () => {
    vi.mocked(getSessionProfile).mockResolvedValue(null)
    // Con rutas [locale] el redirect va prefijado (getLocale=es en tests).
    await expect(WritePage(pageProps())).rejects.toThrow('redirect:/es/signin')
    expect(redirectMock).toHaveBeenCalledWith('/es/signin')
  })

  it('con sesión renderiza el editor con los topics reales y las covers generated-*', async () => {
    vi.mocked(getSessionProfile).mockResolvedValue(PROFILE)
    vi.mocked(getTopics).mockResolvedValue([
      { id: '00000000-0000-4000-a000-000000000002', name: 'Essays', slug: 'essays', description: 'x' },
    ])

    // El editor monta el UserMenu (useTranslations) → NextIntlClientProvider.
    renderWithIntl(await WritePage(pageProps()))

    expect(screen.getByRole('form', { name: 'Escribir una historia' })).toBeInTheDocument()
    expect(screen.getByRole('img', { name: 'Maya Linde' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Añadir etiqueta' })).toBeInTheDocument()

    // El selector de covers (galería) ofrece solo las generated-*.png (no textura).
    const user = userEvent.setup()
    await user.click(screen.getByRole('button', { name: 'Elegir de la biblioteca' }))
    expect(screen.getAllByRole('button', { name: /^Usar la portada generated-/ })).toHaveLength(2)
    expect(screen.queryByRole('button', { name: /paper-grain/ })).toBeNull()
  })

  it('con ?draft= precarga el draft propio en el editor (f18: Edit draft)', async () => {
    vi.mocked(getSessionProfile).mockResolvedValue(PROFILE)
    vi.mocked(getTopics).mockResolvedValue([])
    vi.mocked(getDraftForEdit).mockResolvedValue({
      id: '00000000-0000-4000-a000-000000000009',
      title: 'Borrador reabierto',
      content: 'El texto guardado del borrador.',
      cover_image: null,
      visibility: 'public',
      topics: [],
    } as DraftForEdit)

    renderWithIntl(await WritePage(pageProps({ draft: '00000000-0000-4000-a000-000000000009' })))

    expect(screen.getByRole('textbox', { name: 'Título' })).toHaveValue('Borrador reabierto')
    expect(screen.getByRole('textbox', { name: 'Historia' })).toHaveValue(
      'El texto guardado del borrador.'
    )
  })

  it('con ?draft= inválido (ajeno, published o inexistente) responde notFound', async () => {
    vi.mocked(getSessionProfile).mockResolvedValue(PROFILE)
    vi.mocked(getTopics).mockResolvedValue([])
    vi.mocked(getDraftForEdit).mockResolvedValue(null)

    await expect(WritePage(pageProps({ draft: 'ajeno' }))).rejects.toThrow('NEXT_NOT_FOUND')
    expect(notFoundMock).toHaveBeenCalled()
  })
})
