import { screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { renderWithIntl } from '@/test/render-intl'
import SignInPage, { generateMetadata } from './page'

vi.mock('@/lib/actions/auth', () => ({
  signIn: vi.fn(),
}))

async function renderSignInPage () {
  renderWithIntl(await SignInPage())
}

describe('SignInPage (/signin, frame WLzu1)', () => {
  it('muestra el heading Playfair y el subtítulo del diseño', async () => {
    await renderSignInPage()
    const heading = screen.getByRole('heading', { level: 1, name: 'Bienvenida de nuevo' })
    expect(heading).toHaveClass('font-heading', 'text-[34px]', 'font-bold')
    expect(screen.getByText('Inicia sesión para seguir leyendo y escribiendo historias.')).toBeInTheDocument()
  })

  it('muestra la cita y el caption de la página uno de la guía de campo', async () => {
    await renderSignInPage()
    expect(screen.getByText('«Toda historia empieza cuando alguien abre el libro.»')).toBeInTheDocument()
    expect(screen.getByText('— La guía de campo de gusblog, página uno')).toBeInTheDocument()
  })

  it('el toggle navega entre /signin y /signup y marca Sign in como activo', async () => {
    await renderSignInPage()
    const toggle = screen.getByRole('navigation', { name: 'Autenticación' })
    expect(toggle).toBeInTheDocument()
    const signIn = screen.getByRole('link', { name: 'Iniciar sesión' })
    expect(signIn).toHaveAttribute('href', '/signin')
    expect(signIn).toHaveAttribute('aria-current', 'page')
    const createAccount = screen.getByRole('link', { name: 'Crear cuenta' })
    expect(createAccount).toHaveAttribute('href', '/signup')
    expect(createAccount).not.toHaveAttribute('aria-current')
  })

  it('el formulario tiene campos email y password con labels accesibles', async () => {
    await renderSignInPage()
    expect(screen.getByLabelText('Correo')).toHaveAttribute('type', 'email')
    expect(screen.getByLabelText('Contraseña')).toHaveAttribute('type', 'password')
  })

  it('¿Olvidaste tu contraseña? enlaza a /reset-password', async () => {
    await renderSignInPage()
    expect(screen.getByRole('link', { name: '¿Olvidaste tu contraseña?' }))
      .toHaveAttribute('href', '/reset-password')
  })

  it('el botón de Google está deshabilitado honesto con title (OAuth fuera de alcance)', async () => {
    await renderSignInPage()
    const google = screen.getByRole('button', { name: 'Continuar con Google' })
    expect(google).toBeDisabled()
    expect(google).toHaveAttribute('title', 'El acceso con Google aún no está disponible')
  })

  it('muestra el texto legal de los quiet terms', async () => {
    await renderSignInPage()
    expect(
      screen.getByText(/Al continuar aceptas las reglas tranquilas de gusblog/)
    ).toHaveClass('font-caption', 'text-[11px]', 'text-text-muted')
  })

  it('generateMetadata localiza título y descripción + hreflang/canonical', async () => {
    const meta = await generateMetadata({ params: Promise.resolve({ locale: 'es' }) })
    expect(meta.title).toBe('Iniciar sesión')
    expect(meta.alternates?.canonical).toBe('/es/signin')
    expect(meta.alternates?.languages).toEqual({ es: '/es/signin', en: '/en/signin' })
  })
})
