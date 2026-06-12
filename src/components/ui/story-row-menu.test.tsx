import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { DeleteDraftResult } from '@/lib/actions/posts'

import { StoryRowMenu } from './story-row-menu'

const { deleteDraftMock } = vi.hoisted(() => ({
  deleteDraftMock: vi.fn<(postId: string) => Promise<DeleteDraftResult>>(),
}))

vi.mock('@/lib/actions/posts', () => ({
  deleteDraft: deleteDraftMock,
}))

const DRAFT = {
  id: '00000000-0000-4000-a000-000000000001',
  title: 'Field notes from the window seat',
  slug: 'field-notes',
  status: 'draft' as const,
}

const PUBLISHED = { ...DRAFT, id: '00000000-0000-4000-a000-000000000002', status: 'published' as const }

describe('StoryRowMenu', () => {
  beforeEach(() => {
    deleteDraftMock.mockReset()
  })

  it('es un botón ellipsis accesible con menú cerrado por defecto', () => {
    render(<StoryRowMenu story={DRAFT} />)
    const trigger = screen.getByRole('button', {
      name: 'Actions for Field notes from the window seat',
    })
    expect(trigger).toHaveAttribute('aria-haspopup', 'menu')
    expect(trigger).toHaveAttribute('aria-expanded', 'false')
    expect(screen.queryByRole('menu')).toBeNull()
  })

  it('en un draft abre menú con Edit draft (→ /write?draft=) y Delete draft', async () => {
    const user = userEvent.setup()
    render(<StoryRowMenu story={DRAFT} />)
    await user.click(screen.getByRole('button', { name: /Actions for/ }))

    expect(screen.getByRole('button', { name: /Actions for/ })).toHaveAttribute(
      'aria-expanded', 'true'
    )
    expect(screen.getByRole('menuitem', { name: 'Edit draft' })).toHaveAttribute(
      'href', `/write?draft=${DRAFT.id}`
    )
    expect(screen.getByRole('menuitem', { name: 'Delete draft' })).toBeInTheDocument()
    expect(screen.queryByRole('menuitem', { name: 'View story' })).toBeNull()
  })

  it('en un published solo ofrece View story hacia /post/[slug]', async () => {
    const user = userEvent.setup()
    render(<StoryRowMenu story={PUBLISHED} />)
    await user.click(screen.getByRole('button', { name: /Actions for/ }))

    expect(screen.getByRole('menuitem', { name: 'View story' })).toHaveAttribute(
      'href', '/post/field-notes'
    )
    expect(screen.queryByRole('menuitem', { name: 'Delete draft' })).toBeNull()
    expect(screen.queryByRole('menuitem', { name: 'Edit draft' })).toBeNull()
  })

  it('Delete draft pide confirmación accesible y Cancel NO borra nada', async () => {
    const user = userEvent.setup()
    render(<StoryRowMenu story={DRAFT} />)
    await user.click(screen.getByRole('button', { name: /Actions for/ }))
    await user.click(screen.getByRole('menuitem', { name: 'Delete draft' }))

    const dialog = screen.getByRole('alertdialog', {
      name: 'Delete draft Field notes from the window seat',
    })
    expect(dialog).toHaveTextContent('Delete this draft?')

    await user.click(screen.getByRole('button', { name: 'Cancel' }))
    expect(screen.queryByRole('alertdialog')).toBeNull()
    expect(deleteDraftMock).not.toHaveBeenCalled()
    // Cancel cierra el popover entero: el trigger queda listo para reabrir.
    expect(screen.getByRole('button', { name: /Actions for/ })).toHaveAttribute(
      'aria-expanded', 'false'
    )
  })

  it('confirmar Delete llama a la action con el id y cierra el menú', async () => {
    deleteDraftMock.mockResolvedValue({ ok: true })
    const user = userEvent.setup()
    render(<StoryRowMenu story={DRAFT} />)
    await user.click(screen.getByRole('button', { name: /Actions for/ }))
    await user.click(screen.getByRole('menuitem', { name: 'Delete draft' }))
    await user.click(screen.getByRole('button', { name: 'Delete' }))

    expect(deleteDraftMock).toHaveBeenCalledWith(DRAFT.id)
    expect(screen.queryByRole('alertdialog')).toBeNull()
    expect(screen.getByRole('button', { name: /Actions for/ })).toHaveAttribute(
      'aria-expanded', 'false'
    )
  })

  it('si la action falla, el error se muestra inline y el diálogo sigue abierto', async () => {
    deleteDraftMock.mockResolvedValue({ ok: false, error: 'Only your own drafts can be deleted.' })
    const user = userEvent.setup()
    render(<StoryRowMenu story={DRAFT} />)
    await user.click(screen.getByRole('button', { name: /Actions for/ }))
    await user.click(screen.getByRole('menuitem', { name: 'Delete draft' }))
    await user.click(screen.getByRole('button', { name: 'Delete' }))

    const alert = await screen.findByRole('alert')
    expect(alert).toHaveTextContent('Only your own drafts can be deleted.')
    expect(screen.getByRole('alertdialog')).toBeInTheDocument()
  })

  it('Escape cierra el menú (patrón UserMenu)', async () => {
    const user = userEvent.setup()
    render(<StoryRowMenu story={DRAFT} />)
    await user.click(screen.getByRole('button', { name: /Actions for/ }))
    expect(screen.getByRole('menu')).toBeInTheDocument()

    await user.keyboard('{Escape}')
    expect(screen.queryByRole('menu')).toBeNull()
  })
})
