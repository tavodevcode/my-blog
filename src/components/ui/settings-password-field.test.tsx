import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { SettingsPasswordField } from './settings-password-field'

describe('SettingsPasswordField', () => {
  it('expone el campo password con label visible y name para el FormData', () => {
    render(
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
    render(
      <SettingsPasswordField
        id='f-pass'
        name='password'
        label='New password'
        autoComplete='new-password'
      />
    )
    const input = screen.getByLabelText('New password')
    const toggle = screen.getByRole('button', { name: 'Show password' })

    expect(toggle).toHaveAttribute('aria-pressed', 'false')
    await user.click(toggle)
    expect(input).toHaveAttribute('type', 'text')
    expect(toggle).toHaveAttribute('aria-pressed', 'true')
    await user.click(toggle)
    expect(input).toHaveAttribute('type', 'password')
  })

  it('muestra el error de la action inline', () => {
    render(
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
