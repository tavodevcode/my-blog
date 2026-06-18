import { screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { renderWithIntl } from '@/test/render-intl'
import SignUpPage, { generateMetadata } from './page'

vi.mock('@/lib/actions/auth', () => ({
  signUp: vi.fn(),
}))

async function renderSignUpPage () {
  renderWithIntl(await SignUpPage())
}

describe('SignUpPage (/signup, frame c5vZ7X)', () => {
  it('muestra el heading Playfair y el subtítulo del diseño', async () => {
    await renderSignUpPage()
    const heading = screen.getByRole('heading', { level: 1, name: 'Empieza tu historia' })
    expect(heading).toHaveClass('font-heading', 'text-[34px]', 'font-bold')
    expect(screen.getByText('Solo te lleva un minuto. Tu primer borrador puede esperar.')).toBeInTheDocument()
  })

  it('muestra la cita y el caption de la página dos de la guía de campo', async () => {
    await renderSignUpPage()
    expect(screen.getByText('«Las páginas en blanco son historias esperando con paciencia.»')).toBeInTheDocument()
    expect(screen.getByText('— La guía de campo de gusblog, página dos')).toBeInTheDocument()
  })

  it('el toggle marca Create account como activo y Sign in navegable', async () => {
    await renderSignUpPage()
    const createAccount = screen.getByRole('link', { name: 'Crear cuenta' })
    expect(createAccount).toHaveAttribute('href', '/signup')
    expect(createAccount).toHaveAttribute('aria-current', 'page')
    const signIn = screen.getByRole('link', { name: 'Iniciar sesión' })
    expect(signIn).toHaveAttribute('href', '/signin')
    expect(signIn).not.toHaveAttribute('aria-current')
  })

  it('el formulario tiene name, email y password con labels accesibles', async () => {
    await renderSignUpPage()
    expect(screen.getByLabelText('Nombre')).toHaveAttribute('placeholder', '¿Cómo te llamamos?')
    expect(screen.getByLabelText('Correo')).toHaveAttribute('type', 'email')
    expect(screen.getByLabelText('Contraseña')).toHaveAttribute('placeholder', 'Crea una contraseña')
  })

  it('muestra el hint de password del diseño (sparkles + Geist 12)', async () => {
    await renderSignUpPage()
    expect(
      screen.getByText(/Al menos 8 caracteres — que valga la pena recordarla/)
    ).toHaveClass('font-caption', 'text-xs', 'text-text-muted')
  })

  it('el botón de Google está deshabilitado honesto con title', async () => {
    await renderSignUpPage()
    const google = screen.getByRole('button', { name: 'Registrarse con Google' })
    expect(google).toBeDisabled()
    expect(google).toHaveAttribute('title', 'El acceso con Google aún no está disponible')
  })

  it('generateMetadata localiza título y hreflang/canonical', async () => {
    const meta = await generateMetadata({ params: Promise.resolve({ locale: 'es' }) })
    expect(meta.title).toBe('Crear cuenta')
    expect(meta.alternates?.languages).toEqual({ es: '/es/signup', en: '/en/signup' })
  })
})
