import { screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { renderWithIntl } from '@/test/render-intl'
import { AuthFormPanel } from './auth-form-panel'

function renderPanel (active: 'signin' | 'signup' = 'signin') {
  return renderWithIntl(
    <AuthFormPanel
      heading='Welcome back'
      subheading='Sign in to keep reading and writing.'
      active={active}
      googleLabel='Continue with Google'
    >
      <form aria-label='Sign in'>el formulario</form>
    </AuthFormPanel>
  )
}

describe('AuthFormPanel', () => {
  it('renderiza heading h1 Playfair, subheading y el children (formulario)', () => {
    renderPanel()
    const heading = screen.getByRole('heading', { level: 1, name: 'Welcome back' })
    expect(heading).toHaveClass('font-heading', 'font-bold')
    expect(screen.getByText('Sign in to keep reading and writing.')).toBeInTheDocument()
    expect(screen.getByRole('form', { name: 'Sign in' })).toHaveTextContent('el formulario')
  })

  it('el toggle es navegación real /signin ↔ /signup con aria-current en el activo', () => {
    renderPanel('signin')
    const toggle = screen.getByRole('navigation', { name: 'Autenticación' })
    const signIn = within(toggle).getByRole('link', { name: 'Iniciar sesión' })
    const signUp = within(toggle).getByRole('link', { name: 'Crear cuenta' })

    expect(signIn).toHaveAttribute('href', '/signin')
    expect(signUp).toHaveAttribute('href', '/signup')
    expect(signIn).toHaveAttribute('aria-current', 'page')
    expect(signIn).toHaveClass('bg-accent-primary', 'text-text-inverse')
    expect(signUp).not.toHaveAttribute('aria-current')
    expect(signUp).toHaveClass('text-text-muted')
  })

  it('con active signup el segmento activo se invierte', () => {
    renderPanel('signup')
    const toggle = screen.getByRole('navigation', { name: 'Autenticación' })
    expect(within(toggle).getByRole('link', { name: 'Crear cuenta' })).toHaveAttribute('aria-current', 'page')
    expect(within(toggle).getByRole('link', { name: 'Iniciar sesión' })).not.toHaveAttribute('aria-current')
  })

  it('el botón de Google está deshabilitado honesto, con label por props y title', () => {
    renderPanel()
    const google = screen.getByRole('button', { name: 'Continue with Google' })
    expect(google).toBeDisabled()
    expect(google).toHaveAttribute('title', 'El acceso con Google aún no está disponible')
  })

  it('muestra la marca gusblog y la nota legal', () => {
    renderPanel()
    expect(screen.getByText('gusblog')).toHaveClass('font-heading')
    expect(screen.getByText(/reglas tranquilas/)).toHaveClass('font-caption')
  })

  it('sin active ni googleLabel no renderiza toggle, divider ni botón Google (pantallas de reset)', () => {
    renderWithIntl(
      <AuthFormPanel heading='Reset your password' subheading='Un subtítulo'>
        <form aria-label='Reset your password'>el formulario</form>
      </AuthFormPanel>
    )
    expect(screen.queryByRole('navigation', { name: 'Autenticación' })).toBeNull()
    expect(screen.queryByText('o')).toBeNull()
    expect(screen.queryByRole('button')).toBeNull()
  })

  it('en mobile (ksJo2): heading 28, subheading oculto con toggle, y toggle/Google/legal fluidos', () => {
    renderPanel()
    expect(screen.getByRole('heading', { level: 1, name: 'Welcome back' }))
      .toHaveClass('max-md:text-[28px]')
    // Los frames con toggle no muestran subheading <768px.
    expect(screen.getByText('Sign in to keep reading and writing.')).toHaveClass('max-md:hidden')
    expect(screen.getByRole('navigation', { name: 'Autenticación' })).toHaveClass('max-md:w-full')
    expect(screen.getByRole('button', { name: 'Continue with Google' })).toHaveClass('max-md:w-full')
    // Sin legalOnMobile la legal es solo-desktop (ksJo2/K06an/I9mwE no la dibujan).
    expect(screen.getByText(/reglas tranquilas/)).toHaveClass('max-md:hidden')
  })

  it('con mobileDivider false (K06an) el divider "or" es solo-desktop', () => {
    renderWithIntl(
      <AuthFormPanel
        heading='Begin your story'
        subheading='Un subtítulo'
        active='signup'
        googleLabel='Sign up with Google'
        mobileDivider={false}
      >
        <form aria-label='Create account'>el formulario</form>
      </AuthFormPanel>
    )
    expect(screen.getByText('o').parentElement).toHaveClass('max-md:hidden')
  })

  it('con mobileHeadingSize 26 y legalOnMobile (YPutl/B4FXp) el heading baja y la legal queda visible a 300w', () => {
    renderWithIntl(
      <AuthFormPanel
        heading='Check your inbox'
        subheading='Un subtítulo'
        legal='La legal'
        mobileHeadingSize={26}
        legalOnMobile
      >
        <form aria-label='Resend reset email'>el formulario</form>
      </AuthFormPanel>
    )
    expect(screen.getByRole('heading', { level: 1, name: 'Check your inbox' }))
      .toHaveClass('max-md:text-[26px]')
    const legal = screen.getByText('La legal')
    expect(legal).toHaveClass('max-md:max-w-[300px]')
    expect(legal).not.toHaveClass('max-md:hidden')
    // Sin toggle el subheading sí se ve en mobile (sub 14 a 300w de I9mwE/YPutl/B4FXp).
    expect(screen.getByText('Un subtítulo')).not.toHaveClass('max-md:hidden')
  })

  it('renderiza el badge entre el logo y el heading, y la legal por props sustituye a los quiet terms', () => {
    renderWithIntl(
      <AuthFormPanel
        heading='Check your inbox'
        subheading='Un subtítulo'
        badge={<span data-testid='mail-mark-badge'>el badge</span>}
        legal={'Didn\'t get it? Check your spam folder.'}
      >
        <form aria-label='Resend reset email'>el formulario</form>
      </AuthFormPanel>
    )
    expect(screen.getByTestId('mail-mark-badge')).toBeInTheDocument()
    expect(screen.getByText(/Check your spam folder/)).toHaveClass('font-caption', 'text-text-muted')
    expect(screen.queryByText(/reglas tranquilas/)).toBeNull()
  })
})
