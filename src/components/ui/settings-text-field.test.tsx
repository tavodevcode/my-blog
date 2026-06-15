import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { SettingsTextField } from './settings-text-field'

describe('SettingsTextField', () => {
  it('expone el input con label visible y name para el FormData', () => {
    render(
      <SettingsTextField id='f-name' name='name' label='Display name' defaultValue='June Okafor' />
    )
    const input = screen.getByLabelText('Display name')
    expect(input).toHaveAttribute('name', 'name')
    expect(input).toHaveValue('June Okafor')
    expect(screen.getByText('Display name')).toHaveClass('uppercase', 'text-text-muted')
  })

  it('en modo controlado propaga lo tecleado por onChange', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(
      <SettingsTextField id='f-user' name='username' label='Username' value='june' onChange={onChange} />
    )

    await user.type(screen.getByLabelText('Username'), 'x')
    expect(onChange).toHaveBeenCalledWith('junex')
  })

  it('multiline renderiza un textarea (BIO del frame)', () => {
    render(
      <SettingsTextField id='f-bio' name='bio' label='Bio' multiline defaultValue='Craft notes.' />
    )
    const textarea = screen.getByLabelText('Bio')
    expect(textarea.tagName).toBe('TEXTAREA')
    expect(textarea).toHaveValue('Craft notes.')
  })

  it('disabled honesto: el campo no es editable y el hint explica el porqué', () => {
    render(
      <SettingsTextField
        id='f-email'
        name='email'
        label='Email'
        value='june@example.com'
        disabled
        hint='Changing your email needs a confirmation message.'
      />
    )
    const input = screen.getByLabelText('Email')
    expect(input).toBeDisabled()
    expect(input).toHaveValue('june@example.com')
    expect(input).toHaveAccessibleDescription('Changing your email needs a confirmation message.')
  })

  it('el error de validación se muestra inline con role alert y aria-describedby', () => {
    render(
      <SettingsTextField
        id='f-user'
        name='username'
        label='Username'
        defaultValue='mayalinde'
        error='That username is already taken.'
      />
    )
    const alert = screen.getByRole('alert')
    expect(alert).toHaveTextContent('That username is already taken.')
    expect(screen.getByLabelText('Username'))
      .toHaveAccessibleDescription('That username is already taken.')
  })

  it('sin error ni hint no hay alert ni descripción', () => {
    render(<SettingsTextField id='f-name' name='name' label='Display name' />)
    expect(screen.queryByRole('alert')).toBeNull()
    expect(screen.getByLabelText('Display name')).not.toHaveAttribute('aria-describedby')
  })

  it('el contenedor del input lleva crayon-field (anillo de foco limpio, f35)', () => {
    render(<SettingsTextField id='f-name' name='name' label='Display name' />)
    const input = screen.getByLabelText('Display name')
    expect(input.parentElement).toHaveClass('crayon-field')
  })

  it('el contenedor del textarea (BIO) lleva crayon-field (f35)', () => {
    render(<SettingsTextField id='f-bio' name='bio' label='Bio' multiline />)
    const textarea = screen.getByLabelText('Bio')
    expect(textarea.parentElement).toHaveClass('crayon-field')
  })
})
