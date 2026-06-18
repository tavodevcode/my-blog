import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { getSettingsProfile } from '@/lib/queries/get-settings-profile'
import type { SettingsProfile } from '@/lib/queries/get-settings-profile'
import { renderWithIntl } from '@/test/render-intl'
import SettingsPage, { generateMetadata } from './page'

// Server Component: se mockea la capa de datos (patrón del test de /write)
// más el listado de ilustraciones del filesystem y el redirect de Next.
vi.mock('@/lib/supabase/server', () => ({
  createClient: vi.fn(async () => ({})),
}))
vi.mock('@/lib/queries/get-settings-profile', () => ({
  getSettingsProfile: vi.fn(),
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
// Las server actions no se ejecutan aquí, pero los forms y el menú importan
// next/cache vía lib/actions/{settings,auth}: se aíslan.
vi.mock('@/lib/actions/settings', () => ({
  updateProfile: vi.fn(),
  changePassword: vi.fn(),
}))
vi.mock('@/lib/actions/auth', () => ({
  signOut: vi.fn(),
}))

const { redirectMock } = vi.hoisted(() => ({
  redirectMock: vi.fn((destination: string) => {
    throw new Error(`redirect:${destination}`)
  }),
}))
vi.mock('next/navigation', () => ({
  redirect: redirectMock,
}))

const PROFILE: SettingsProfile = {
  id: '00000000-0000-4000-a000-000000000001',
  username: 'june-okafor',
  name: 'June Okafor',
  bio: 'Editor by day, eraser by night.',
  avatar_url: '/images/generated-1781129325239.png',
  email: 'june@example.com',
}

function pageProps (params: { section?: string } = {}) {
  return { searchParams: Promise.resolve(params) }
}

describe('/settings (page)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(getSettingsProfile).mockResolvedValue(PROFILE)
  })

  it('sin sesión redirige a /signin (cinturón además del middleware f8)', async () => {
    vi.mocked(getSettingsProfile).mockResolvedValue(null)
    // Con rutas [locale] el redirect va prefijado (getLocale=es en tests).
    await expect(SettingsPage(pageProps())).rejects.toThrow('redirect:/es/signin')
    expect(redirectMock).toHaveBeenCalledWith('/es/signin')
  })

  it('por defecto renderiza header, menú con Profile activo y el form Public profile', async () => {
    renderWithIntl(await SettingsPage(pageProps()))

    expect(screen.getByRole('heading', { level: 1, name: 'Ajustes' })).toBeInTheDocument()
    expect(screen.getByText('Tu rincón, tus reglas.')).toBeInTheDocument()
    expect(screen.getByRole('navigation', { name: 'Secciones de ajustes' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Perfil' })).toHaveAttribute('aria-current', 'page')
    expect(screen.getByRole('form', { name: 'Perfil público' })).toBeInTheDocument()
    expect(screen.getByLabelText('Nombre visible')).toHaveValue('June Okafor')
    expect(screen.getByLabelText('Correo')).toBeDisabled()
    expect(screen.queryByRole('form', { name: 'Cuenta' })).toBeNull()
  })

  it('?section=account renderiza el form de password con Account activo', async () => {
    renderWithIntl(await SettingsPage(pageProps({ section: 'account' })))

    expect(screen.getByRole('link', { name: 'Cuenta' })).toHaveAttribute('aria-current', 'page')
    expect(screen.getByRole('form', { name: 'Cuenta' })).toBeInTheDocument()
    expect(screen.getByLabelText('Nueva contraseña')).toBeInTheDocument()
    expect(screen.queryByRole('form', { name: 'Perfil público' })).toBeNull()
  })

  it('el selector de avatar ofrece solo las ilustraciones generated-*', async () => {
    const user = userEvent.setup()
    renderWithIntl(await SettingsPage(pageProps()))

    await user.click(screen.getByRole('button', { name: 'Cambiar foto' }))
    expect(screen.getAllByRole('button', { name: /^Usar el retrato generated-/ })).toHaveLength(2)
    expect(screen.queryByRole('button', { name: /paper-grain/ })).toBeNull()
  })

  it('una sección desconocida cae en Profile (sin secciones fantasma)', async () => {
    renderWithIntl(await SettingsPage(pageProps({ section: 'notifications' })))
    expect(screen.getByRole('form', { name: 'Perfil público' })).toBeInTheDocument()
  })

  it('generateMetadata localiza el título del documento + hreflang/canonical', async () => {
    const meta = await generateMetadata({ params: Promise.resolve({ locale: 'es' }) })
    expect(meta.title).toBe('Ajustes')
    expect(meta.alternates?.languages).toEqual({ es: '/es/settings', en: '/en/settings' })
  })
})
