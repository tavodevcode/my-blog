import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { describe, expect, it } from 'vitest'
import { useDialogFocusTrap } from './use-dialog-focus-trap'

// Componente de prueba: un disparador que abre un diálogo con tres botones.
function Harness () {
  const [open, setOpen] = useState(false)
  const dialogRef = useDialogFocusTrap<HTMLDivElement>({ open, onClose: () => setOpen(false) })

  return (
    <div>
      <button type='button' onClick={() => setOpen(true)}>Open</button>
      {open && (
        <div ref={dialogRef} role='dialog' aria-modal='true' aria-label='Test dialog'>
          <button type='button'>First</button>
          <button type='button'>Second</button>
          <button type='button'>Third</button>
        </div>
      )}
    </div>
  )
}

describe('useDialogFocusTrap', () => {
  it('al abrir mueve el foco al primer focusable del diálogo', async () => {
    const user = userEvent.setup()
    render(<Harness />)
    await user.click(screen.getByRole('button', { name: 'Open' }))
    expect(screen.getByRole('button', { name: 'First' })).toHaveFocus()
  })

  it('Tab desde el último vuelve al primero y Shift+Tab desde el primero al último', async () => {
    const user = userEvent.setup()
    render(<Harness />)
    await user.click(screen.getByRole('button', { name: 'Open' }))

    const first = screen.getByRole('button', { name: 'First' })
    const third = screen.getByRole('button', { name: 'Third' })

    third.focus()
    await user.tab()
    expect(first).toHaveFocus()

    await user.tab({ shift: true })
    expect(third).toHaveFocus()
  })

  it('Escape llama a onClose y devuelve el foco al disparador', async () => {
    const user = userEvent.setup()
    render(<Harness />)
    const trigger = screen.getByRole('button', { name: 'Open' })
    await user.click(trigger)
    expect(screen.getByRole('dialog')).toBeInTheDocument()

    await user.keyboard('{Escape}')
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(trigger).toHaveFocus()
  })
})
