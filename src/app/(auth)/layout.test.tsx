import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import AuthLayout from './layout'

describe('(auth) layout', () => {
  it('renderiza solo el contenido, sin Top Nav ni Footer (diseño de las pantallas auth)', () => {
    render(
      <AuthLayout>
        <p>formulario de auth</p>
      </AuthLayout>
    )
    expect(screen.getByText('formulario de auth')).toBeInTheDocument()
    expect(screen.queryByRole('navigation')).toBeNull()
    expect(screen.queryByRole('contentinfo')).toBeNull()
  })
})
