import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { LockKeyhole } from 'lucide-react'
import { describe, expect, it } from 'vitest'
import { renderWithIntl } from '@/test/render-intl'
import { AuthPasswordField } from './auth-password-field'

function renderField (name?: string) {
  return renderWithIntl(
    <AuthPasswordField
      id='password'
      label='Password'
      placeholder='Your password'
      autoComplete='current-password'
      name={name}
    />
  )
}

describe('AuthPasswordField', () => {
  it('arranca oculto: input type password, requerido (aria-required) y con autocomplete', () => {
    renderField()
    const input = screen.getByLabelText('Password')
    expect(input).toHaveAttribute('type', 'password')
    expect(input).toHaveAttribute('autocomplete', 'current-password')
    expect(input).toBeRequired()
    expect(input).toHaveAttribute('aria-required', 'true')
  })

  it('el eye toggle alterna visibilidad y el label refleja la acción (AA-007)', async () => {
    const user = userEvent.setup()
    renderField()
    const input = screen.getByLabelText('Password')
    const toggle = screen.getByRole('button', { name: 'Mostrar contraseña' })

    expect(toggle).toHaveAttribute('type', 'button')
    expect(toggle).toHaveAttribute('aria-pressed', 'false')

    await user.click(toggle)
    expect(input).toHaveAttribute('type', 'text')
    expect(toggle).toHaveAttribute('aria-pressed', 'true')
    // El label es dinámico: con la password visible, la acción es ocultarla.
    expect(screen.getByRole('button', { name: 'Ocultar contraseña' })).toBe(toggle)

    await user.click(toggle)
    expect(input).toHaveAttribute('type', 'password')
    expect(toggle).toHaveAttribute('aria-pressed', 'false')
    expect(screen.getByRole('button', { name: 'Mostrar contraseña' })).toBe(toggle)
  })

  it('name por defecto password, sustituible para el signup', () => {
    const first = renderField()
    expect(screen.getByLabelText('Password')).toHaveAttribute('name', 'password')
    first.unmount()

    renderField('new-password')
    expect(screen.getByLabelText('Password')).toHaveAttribute('name', 'new-password')
  })

  it('icono lock por defecto, configurable a lock-keyhole para el Repeat de /new-password', () => {
    const first = renderField()
    expect(first.container.querySelector('svg.lucide-lock')).not.toBeNull()
    first.unmount()

    const { container } = renderWithIntl(
      <AuthPasswordField
        id='repeat'
        label='Repeat new password'
        placeholder='Repeat new password'
        autoComplete='new-password'
        icon={LockKeyhole}
      />
    )
    expect(container.querySelector('svg.lucide-lock-keyhole')).not.toBeNull()
  })
})
