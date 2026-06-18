import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { renderWithIntl } from '@/test/render-intl'
import { SettingsPasswordField } from './settings-password-field'

describe('SettingsPasswordField', () => {
  it('expone el campo password con label visible y name para el FormData', () => {
    renderWithIntl(
      <SettingsPasswordField
        id='f-pass'
        name='password'
        label='New password'
        autoComplete='new-password'
      />
    )
    const input = screen.getByLabelText('New password')
    expect(input).toHaveAttribute('type', 'password')
    expect(input).toHaveAttribute('name', 'password')
    expect(input).toHaveAttribute('autocomplete', 'new-password')
  })

  it('el eye toggle muestra y oculta la password con aria-pressed', async () => {
    const user = userEvent.setup()
    renderWithIntl(
      <SettingsPasswordField
        id='f-pass'
        name='password'
        label='New password'
        autoComplete='new-password'
      />
    )
    const input = screen.getByLabelText('New password')
    const toggle = screen.getByRole('button', { name: 'Mostrar contraseña' })

    expect(toggle).toHaveAttribute('aria-pressed', 'false')
    await user.click(toggle)
    expect(input).toHaveAttribute('type', 'text')
    expect(toggle).toHaveAttribute('aria-pressed', 'true')
    await user.click(toggle)
    expect(input).toHaveAttribute('type', 'password')
  })

  it('muestra el error de la action inline', () => {
    renderWithIntl(
      <SettingsPasswordField
        id='f-pass'
        name='password'
        label='New password'
        autoComplete='new-password'
        error='Your password needs at least 8 characters.'
      />
    )
    expect(screen.getByRole('alert')).toHaveTextContent('at least 8 characters')
  })
})
