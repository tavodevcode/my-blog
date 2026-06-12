import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { EditorFormState } from '@/lib/actions/posts'
import type { Topic } from '@/lib/queries/get-topics'

import { WriteEditor } from './write-editor'

const { saveDraftMock, publishPostMock } = vi.hoisted(() => ({
  saveDraftMock: vi.fn<(prev: EditorFormState, formData: FormData) => Promise<EditorFormState>>(),
  publishPostMock: vi.fn<(prev: EditorFormState, formData: FormData) => Promise<EditorFormState>>(),
}))

vi.mock('@/lib/actions/posts', () => ({
  saveDraft: saveDraftMock,
  publishPost: publishPostMock,
}))

function makeTopic (n: number, name: string): Topic {
  return {
    id: `00000000-0000-4000-a000-00000000000${n}`,
    name,
    slug: name.toLowerCase(),
    description: `Sobre ${name}`,
  }
}

const TOPICS = [makeTopic(1, 'Essays'), makeTopic(2, 'Food')]
const COVERS = ['/images/generated-1.png', '/images/generated-2.png']
const USER = { name: 'Maya Linde', avatarUrl: '/images/generated-9.png' }

function renderEditor () {
  return render(<WriteEditor user={USER} topics={TOPICS} coverOptions={COVERS} />)
}

describe('WriteEditor', () => {
  beforeEach(() => {
    saveDraftMock.mockReset()
    publishPostMock.mockReset()
  })

  it('renderiza el Editor Bar de Mkyd0: logo a /, badge Draft, Save draft, Publish y avatar', () => {
    renderEditor()
    expect(screen.getByRole('link', { name: 'gusblog' })).toHaveAttribute('href', '/')
    expect(screen.getByText('Draft')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Save draft' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Publish' })).toBeInTheDocument()
    expect(screen.getByRole('img', { name: 'Maya Linde' })).toBeInTheDocument()
  })

  it('expone título y cuerpo como campos accesibles dentro del form', () => {
    renderEditor()
    const form = screen.getByRole('form', { name: 'Write a story' })
    expect(within(form).getByRole('textbox', { name: 'Title' })).toHaveAttribute('name', 'title')
    expect(within(form).getByRole('textbox', { name: 'Story' })).toHaveAttribute('name', 'body')
  })

  it('el sidebar muestra Story settings con visibility honesto y Publish now estático', () => {
    renderEditor()
    const aside = screen.getByRole('complementary', { name: 'Story settings' })
    expect(within(aside).getByRole('heading', { name: 'Story settings' })).toBeInTheDocument()
    expect(within(aside).getByRole('radio', { name: /Public/ })).toBeChecked()
    expect(within(aside).getByRole('radio', { name: /Unlisted/ })).toBeDisabled()
    expect(within(aside).getByText('Publish now')).toBeInTheDocument()
    expect(within(aside).queryByRole('button', { name: 'Publish now' })).toBeNull()
  })

  it('las stats son reales: cuenta palabras del cuerpo y estima el min read', async () => {
    const user = userEvent.setup()
    renderEditor()
    expect(screen.getByText('0 words')).toBeInTheDocument()

    await user.type(screen.getByRole('textbox', { name: 'Story' }), 'uno dos tres cuatro cinco')
    expect(screen.getByText('5 words')).toBeInTheDocument()
    expect(screen.getByText('~1 min read')).toBeInTheDocument()
  }, 15000)

  it('Save draft envía título, cuerpo, cover y topics a la action y el badge refleja el guardado', async () => {
    saveDraftMock.mockResolvedValue({
      error: null,
      draftId: 'draft-1',
      savedAt: '2026-06-11T14:35:00.000Z',
    })
    const user = userEvent.setup()
    renderEditor()

    // Pegado en vez de tecleo carácter a carácter: pasa por onChange igual
    // (los campos son controlados) pero no se aborta a mitad bajo carga alta.
    await user.click(screen.getByRole('textbox', { name: 'Title' }))
    await user.paste('La panadería')
    await user.click(screen.getByRole('textbox', { name: 'Story' }))
    await user.paste('El N47 termina en una rotonda.')
    await user.click(screen.getByRole('button', { name: 'Add tag' }))
    await user.click(screen.getByRole('menuitem', { name: 'Food' }))
    await user.click(screen.getByRole('button', { name: /Add a cover image/ }))
    await user.click(screen.getByRole('button', { name: 'Use cover generated-2.png' }))

    await user.click(screen.getByRole('button', { name: 'Save draft' }))

    expect(await screen.findByText(/Draft saved/)).toBeInTheDocument()
    const formData = saveDraftMock.mock.calls[0]?.[1]
    expect(formData?.get('title')).toBe('La panadería')
    expect(formData?.get('body')).toBe('El N47 termina en una rotonda.')
    expect(formData?.get('cover')).toBe('/images/generated-2.png')
    expect(formData?.getAll('topicIds')).toEqual([TOPICS[1].id])
    expect(formData?.get('draftId')).toBe('')
    expect(publishPostMock).not.toHaveBeenCalled()
  }, 15000)

  it('tras guardar, el draftId vuelve a la action como hidden en el siguiente envío', async () => {
    saveDraftMock.mockResolvedValue({
      error: null,
      draftId: 'draft-1',
      savedAt: '2026-06-11T14:35:00.000Z',
    })
    publishPostMock.mockResolvedValue({
      error: 'Pick at least one tag so readers can find your story.',
      draftId: 'draft-1',
      savedAt: null,
    })
    const user = userEvent.setup()
    renderEditor()

    await user.click(screen.getByRole('textbox', { name: 'Title' }))
    await user.paste('La panadería')
    await user.click(screen.getByRole('button', { name: 'Save draft' }))
    await screen.findByText(/Draft saved/)

    // El contenido es controlado: sobrevive al reset de campos que React
    // aplica al completar una form action (regresión cazada por el E2E).
    expect(screen.getByRole('textbox', { name: 'Title' })).toHaveValue('La panadería')

    await user.click(screen.getByRole('button', { name: 'Publish' }))
    await screen.findByRole('alert')

    const formData = publishPostMock.mock.calls[0]?.[1]
    expect(formData?.get('draftId')).toBe('draft-1')
  }, 15000)

  it('el error de publicar se muestra inline con role alert (patrón f8)', async () => {
    publishPostMock.mockResolvedValue({
      error: 'Your story needs a title before publishing.',
      draftId: null,
      savedAt: null,
    })
    const user = userEvent.setup()
    renderEditor()

    await user.click(screen.getByRole('button', { name: 'Publish' }))

    const alert = await screen.findByRole('alert')
    expect(alert).toHaveTextContent('Your story needs a title before publishing.')
    expect(screen.getByRole('textbox', { name: 'Title' })).toBeInTheDocument()
  })
})
