import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { LockKeyhole } from 'lucide-react'
import { describe, expect, it } from 'vitest'
import { AuthPasswordField } from './auth-password-field'

function renderField (name?: string) {
  return render(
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
  it('arranca oculto: input type password, requerido y con autocomplete', () => {
    renderField()
    const input = screen.getByLabelText('Password')
    expect(input).toHaveAttribute('type', 'password')
    expect(input).toHaveAttribute('autocomplete', 'current-password')
    expect(input).toBeRequired()
  })

  it('el eye toggle alterna visibilidad con aria-pressed y label estable', async () => {
    const user = userEvent.setup()
    renderField()
    const input = screen.getByLabelText('Password')
    const toggle = screen.getByRole('button', { name: 'Show password' })

    expect(toggle).toHaveAttribute('type', 'button')
    expect(toggle).toHaveAttribute('aria-pressed', 'false')

    await user.click(toggle)
    expect(input).toHaveAttribute('type', 'text')
    expect(toggle).toHaveAttribute('aria-pressed', 'true')
    // El label no cambia con el estado: el estado lo lleva aria-pressed.
    expect(screen.getByRole('button', { name: 'Show password' })).toBe(toggle)

    await user.click(toggle)
    expect(input).toHaveAttribute('type', 'password')
    expect(toggle).toHaveAttribute('aria-pressed', 'false')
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

    const { container } = render(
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
