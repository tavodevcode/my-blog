import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import Home from './page'

describe('Home (placeholder de bootstrap)', () => {
  it('renderiza el heading del bootstrap', () => {
    render(<Home />)
    expect(screen.getByRole('heading', { name: /gusblog/i })).toBeInTheDocument()
  })
})
