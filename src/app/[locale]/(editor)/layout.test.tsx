import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import EditorLayout from './layout'

describe('(editor) layout', () => {
  it('renderiza solo el contenido, sin Top Nav ni Footer (Mkyd0 trae su propio Editor Bar)', () => {
    render(
      <EditorLayout>
        <p>editor de stories</p>
      </EditorLayout>
    )
    expect(screen.getByText('editor de stories')).toBeInTheDocument()
    expect(screen.queryByRole('navigation')).toBeNull()
    expect(screen.queryByRole('contentinfo')).toBeNull()
  })
})
