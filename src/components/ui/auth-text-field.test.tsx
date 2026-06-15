import { render, screen } from '@testing-library/react'
import { Mail } from 'lucide-react'
import { describe, expect, it } from 'vitest'
import { AuthTextField } from './auth-text-field'

function renderField (overrides: Partial<Parameters<typeof AuthTextField>[0]> = {}) {
  return render(
    <AuthTextField
      id='email'
      name='email'
      label='Email'
      placeholder='you@example.com'
      icon={Mail}
      {...overrides}
    />
  )
}

describe('AuthTextField', () => {
  it('asocia el label sr-only al input (accesible aunque invisible)', () => {
    renderField()
    const input = screen.getByLabelText('Email')
    expect(input).toHaveAttribute('id', 'email')
    expect(input).toHaveAttribute('name', 'email')
    expect(input).toHaveAttribute('placeholder', 'you@example.com')
    expect(screen.getByText('Email')).toHaveClass('sr-only')
  })

  it('por defecto es type text, opcional y con autocomplete sin definir', () => {
    renderField()
    const input = screen.getByLabelText('Email')
    expect(input).toHaveAttribute('type', 'text')
    expect(input).not.toBeRequired()
    expect(input).not.toHaveAttribute('autocomplete')
  })

  it('acepta type, autoComplete y required del consumidor (con aria-required e indicador visible, AA-004)', () => {
    renderField({ type: 'email', autoComplete: 'email', required: true })
    const input = screen.getByLabelText('Email')
    expect(input).toHaveAttribute('type', 'email')
    expect(input).toHaveAttribute('autocomplete', 'email')
    expect(input).toBeRequired()
    expect(input).toHaveAttribute('aria-required', 'true')
    // Indicador visible para usuarios videntes (oculto a AT vía aria-hidden).
    const asterisk = screen.getByText('*')
    expect(asterisk).toHaveAttribute('aria-hidden', 'true')
  })

  it('sin required no expone aria-required ni asterisco visible', () => {
    renderField()
    const input = screen.getByLabelText('Email')
    expect(input).not.toHaveAttribute('aria-required')
    expect(screen.queryByText('*')).toBeNull()
  })

  it('el icono es decorativo y el campo respeta la geometry 360×46 del diseño', () => {
    const { container } = renderField()
    const icon = container.querySelector('svg.lucide-mail')
    expect(icon).toHaveAttribute('aria-hidden', 'true')
    expect(icon).toHaveClass('text-text-muted')
    const wrapper = container.firstElementChild
    expect(wrapper).toHaveClass('h-[46px]', 'w-[360px]', 'rounded-full', 'bg-surface-input')
  })

  it('el contenedor lleva crayon-field (anillo de foco limpio en la píldora, no rectangular en el input) — f35', () => {
    const { container } = renderField()
    expect(container.firstElementChild).toHaveClass('crayon-field')
    // El input interno no pinta su propio anillo (se neutraliza vía .crayon-field input:focus-visible).
    expect(screen.getByLabelText('Email')).toHaveClass('outline-none')
  })

  it('en <768px el campo es fluido (max-md:w-full = 358 con el padding 16 de los frames mobile)', () => {
    const { container } = renderField()
    expect(container.firstElementChild).toHaveClass('max-md:w-full')
  })

  it('renderiza el slot trailing al final del campo', () => {
    renderField({ trailing: <button type='button'>toggle</button> })
    expect(screen.getByRole('button', { name: 'toggle' })).toBeInTheDocument()
  })
})
