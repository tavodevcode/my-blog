import { screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { renderWithIntl } from '@/test/render-intl'
import ResetPasswordPage, { generateMetadata } from './page'

vi.mock('@/lib/actions/auth', () => ({
  requestPasswordReset: vi.fn(),
}))

async function renderResetPage () {
  renderWithIntl(await ResetPasswordPage())
}

describe('ResetPasswordPage (/reset-password, frame BBocL)', () => {
  it('muestra el heading Playfair y el subtítulo del diseño', async () => {
    await renderResetPage()
    const heading = screen.getByRole('heading', { level: 1, name: 'Restablece tu contraseña' })
    expect(heading).toHaveClass('font-heading', 'text-[34px]', 'font-bold')
    expect(
      screen.getByText('Escribe tu correo y te enviaremos un enlace para elegir una nueva.')
    ).toBeInTheDocument()
  })

  it('muestra la cita y el caption de la página tres de la guía de campo', async () => {
    await renderResetPage()
    expect(screen.getByText('«Hasta las mejores historias pierden las llaves a veces.»')).toBeInTheDocument()
    expect(screen.getByText('— La guía de campo de gusblog, página tres')).toBeInTheDocument()
  })

  it('el formulario tiene el campo email y el submit Send reset link', async () => {
    await renderResetPage()
    expect(screen.getByLabelText('Correo')).toHaveAttribute('type', 'email')
    expect(screen.getByRole('button', { name: 'Enviar enlace de restablecimiento' })).toBeInTheDocument()
  })

  it('Back to sign in enlaza a /signin', async () => {
    await renderResetPage()
    expect(screen.getByRole('link', { name: 'Volver a iniciar sesión' }))
      .toHaveAttribute('href', '/signin')
  })

  it('no renderiza toggle, divider ni Google (nodos enabled:false del frame)', async () => {
    await renderResetPage()
    expect(screen.queryByRole('navigation', { name: 'Autenticación' })).toBeNull()
    expect(screen.queryByText('o')).toBeNull()
    expect(screen.queryByRole('button', { name: /Google/ })).toBeNull()
  })

  it('muestra la legal del spam folder en vez de los quiet terms', async () => {
    await renderResetPage()
    expect(
      screen.getByText(/¿Sin correo tras unos minutos\? Revisa tu carpeta de spam/)
    ).toHaveClass('font-caption', 'text-[11px]', 'text-text-muted')
    expect(screen.queryByText(/reglas tranquilas/)).toBeNull()
  })

  it('generateMetadata localiza título y hreflang/canonical', async () => {
    const meta = await generateMetadata({ params: Promise.resolve({ locale: 'es' }) })
    expect(meta.title).toBe('Restablecer contraseña')
    expect(meta.alternates?.languages).toEqual({ es: '/es/reset-password', en: '/en/reset-password' })
  })
})
