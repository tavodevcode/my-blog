import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { Button } from '@/components/ui/button'

import { EmptyState } from './empty-state'

describe('EmptyState', () => {
  it('muestra título (h2 por defecto) y descripción del estado vacío', () => {
    render(
      <EmptyState
        title='Nobody here yet'
        description='Follow a few writers and their new stories will gather here, quietly.'
      />
    )
    const heading = screen.getByRole('heading', { level: 2, name: 'Nobody here yet' })
    expect(heading).toHaveClass('font-heading')
    expect(
      screen.getByText(/Follow a few writers and their new stories/)
    ).toBeInTheDocument()
  })

  it('acepta headingLevel h1 cuando la card es la página entera', () => {
    render(<EmptyState title='Empty' description='Nothing here.' headingLevel='h1' />)
    expect(screen.getByRole('heading', { level: 1, name: 'Empty' })).toBeInTheDocument()
  })

  it('renderiza la acción opcional pasada como children', () => {
    render(
      <EmptyState title='Nobody here yet' description='Follow a few writers.'>
        <Button variant='secondary' href='/authors'>Find writers</Button>
      </EmptyState>
    )
    expect(screen.getByRole('link', { name: 'Find writers' })).toHaveAttribute('href', '/authors')
  })

  it('el icono es decorativo: no expone role img', () => {
    render(<EmptyState title='Empty' description='Nothing here.' />)
    expect(screen.queryByRole('img')).toBeNull()
  })
})
