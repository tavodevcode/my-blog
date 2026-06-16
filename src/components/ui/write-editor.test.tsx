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
const USER_ID = '00000000-0000-4000-a000-000000000001'

// La galería del cover picker funciona offline; el cliente @supabase/ssr solo
// se usa al SUBIR (no en estos flujos) — se mockea por si se importa.
vi.mock('@/lib/supabase/client', () => ({
  createClient: vi.fn(() => ({})),
}))

function renderEditor () {
  return render(<WriteEditor user={USER} userId={USER_ID} topics={TOPICS} coverOptions={COVERS} />)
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

  it('en mobile (P9L6xs): X cierra a /, logo/Save draft/avatar solo-desktop y badge centrado', () => {
    renderEditor()
    const close = screen.getByRole('link', { name: 'Close editor' })
    expect(close).toHaveAttribute('href', '/')
    expect(close).toHaveClass('hidden', 'max-md:flex')
    expect(screen.getByRole('link', { name: 'gusblog' })).toHaveClass('max-md:hidden')
    expect(screen.getByRole('button', { name: 'Save draft' })).toHaveClass('max-md:hidden')
    expect(screen.getByText('Draft').parentElement)
      .toHaveClass('max-md:absolute', 'max-md:left-1/2')
  })

  it('en mobile la toolbar pill es solo-desktop y aparece la M Toolbar fija inferior', () => {
    const { container } = renderEditor()
    expect(container.querySelector('.rounded-full.shadow-featured')).toHaveClass('max-md:hidden')
    const mobileToolbar = container.querySelector('.fixed.bottom-0')
    expect(mobileToolbar).toHaveClass('bg-surface-card', 'md:hidden')
    expect(mobileToolbar?.querySelectorAll('svg.lucide')).toHaveLength(8)
  })

  it('la sidebar Story settings es solo-desktop pero sus inputs siguen en el form (visibility=public)', () => {
    renderEditor()
    const aside = screen.getByRole('complementary', { name: 'Story settings' })
    expect(aside).toHaveClass('max-md:hidden')
    expect(within(aside).getByRole('radio', { name: /Public/ })).toBeChecked()
  })

  it('el radio Unlisted está habilitado (f40) y arranca sin marcar; Public es el default', () => {
    renderEditor()
    const aside = screen.getByRole('complementary', { name: 'Story settings' })
    const unlisted = within(aside).getByRole('radio', { name: /Unlisted/ })
    expect(unlisted).toBeEnabled()
    expect(unlisted).not.toBeChecked()
    expect(within(aside).getByRole('radio', { name: /Public/ })).toBeChecked()
  })

  it('al elegir Unlisted, Publish envía visibility=unlisted a la action', async () => {
    publishPostMock.mockResolvedValue({
      error: 'Pick at least one tag so readers can find your story.',
      draftId: null,
      savedAt: null,
    })
    const user = userEvent.setup()
    renderEditor()

    await user.click(screen.getByRole('textbox', { name: 'Title' }))
    await user.paste('La panadería')
    await user.click(screen.getByRole('radio', { name: /Unlisted/ }))
    expect(screen.getByRole('radio', { name: /Unlisted/ })).toBeChecked()

    await user.click(screen.getByRole('button', { name: 'Publish' }))
    await screen.findByRole('alert')

    const formData = publishPostMock.mock.calls[0]?.[1]
    expect(formData?.get('visibility')).toBe('unlisted')
  }, 15000)

  it('expone título y cuerpo como campos accesibles dentro del form', () => {
    renderEditor()
    const form = screen.getByRole('form', { name: 'Write a story' })
    expect(within(form).getByRole('textbox', { name: 'Title' })).toHaveAttribute('name', 'title')
    expect(within(form).getByRole('textbox', { name: 'Story' })).toHaveAttribute('name', 'body')
  })

  it('el sidebar muestra Story settings con ambas visibilidades y el control de fecha (f41)', () => {
    renderEditor()
    const aside = screen.getByRole('complementary', { name: 'Story settings' })
    expect(within(aside).getByRole('heading', { name: 'Story settings' })).toBeInTheDocument()
    expect(within(aside).getByRole('radio', { name: /Public/ })).toBeChecked()
    expect(within(aside).getByRole('radio', { name: /Unlisted/ })).toBeEnabled()

    // Publish date (f41): input datetime-local real, vacío por defecto, con la
    // ayuda "Publishes now". Reemplaza el div estático "Publish now".
    const publishAt = within(aside).getByLabelText('Publish date')
    expect(publishAt).toHaveAttribute('type', 'datetime-local')
    expect(publishAt).toHaveAttribute('name', 'publishAt')
    expect(publishAt).toHaveValue('')
    expect(within(aside).getByText('Publishes now')).toBeInTheDocument()
  })

  it('al elegir una fecha futura el helper pasa a "Scheduled for later" (f41)', async () => {
    const user = userEvent.setup()
    renderEditor()
    const aside = screen.getByRole('complementary', { name: 'Story settings' })
    const publishAt = within(aside).getByLabelText('Publish date')

    // fireEvent vía type del input datetime-local: el helper depende del value.
    await user.type(publishAt, '2099-12-31T10:30')
    expect(publishAt).toHaveValue('2099-12-31T10:30')
    expect(within(aside).getByText('Scheduled for later')).toBeInTheDocument()
    expect(within(aside).queryByText('Publishes now')).toBeNull()
  }, 15000)

  it('Publish envía publishAt al server action cuando se elige una fecha (f41)', async () => {
    publishPostMock.mockResolvedValue({ error: 'forced', draftId: null, savedAt: null })
    const user = userEvent.setup()
    renderEditor()
    const aside = screen.getByRole('complementary', { name: 'Story settings' })
    await user.type(within(aside).getByLabelText('Publish date'), '2099-12-31T10:30')

    await user.click(screen.getByRole('button', { name: 'Publish' }))
    await screen.findByRole('alert')

    const formData = publishPostMock.mock.calls[0]?.[1]
    expect(formData?.get('publishAt')).toBe('2099-12-31T10:30')
  }, 15000)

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
    await user.click(screen.getByRole('button', { name: 'Choose from library' }))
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

  it('con initialDraft precarga título, cuerpo, cover y tags, y el hidden draftId apunta al draft', async () => {
    saveDraftMock.mockResolvedValue({
      error: null,
      draftId: 'draft-9',
      savedAt: '2026-06-12T10:00:00.000Z',
    })
    const user = userEvent.setup()
    render(
      <WriteEditor
        user={USER}
        userId={USER_ID}
        topics={TOPICS}
        coverOptions={COVERS}
        initialDraft={{
          id: 'draft-9',
          title: 'La panadería del búho',
          body: 'El primer horneado es para los conductores.',
          cover: '/images/generated-2.png',
          topics: [TOPICS[1]],
          visibility: 'public',
        }}
      />
    )

    expect(screen.getByRole('textbox', { name: 'Title' })).toHaveValue('La panadería del búho')
    expect(screen.getByRole('textbox', { name: 'Story' })).toHaveValue(
      'El primer horneado es para los conductores.'
    )
    expect(screen.getByRole('img', { name: 'Cover image' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Remove tag Food' })).toBeInTheDocument()

    // Guardar SIN tocar nada actualiza el draft existente, no crea otro.
    await user.click(screen.getByRole('button', { name: 'Save draft' }))
    await screen.findByText(/Draft saved/)
    const formData = saveDraftMock.mock.calls[0]?.[1]
    expect(formData?.get('draftId')).toBe('draft-9')
    expect(formData?.get('title')).toBe('La panadería del búho')
    expect(formData?.getAll('topicIds')).toEqual([TOPICS[1].id])
  }, 15000)

  it('con initialDraft.visibility unlisted (f40) precarga el radio Unlisted', () => {
    render(
      <WriteEditor
        user={USER}
        userId={USER_ID}
        topics={TOPICS}
        coverOptions={COVERS}
        initialDraft={{
          id: 'draft-u',
          title: 'Borrador no listado',
          body: 'Solo por link.',
          cover: null,
          topics: [TOPICS[0]],
          visibility: 'unlisted',
        }}
      />
    )

    expect(screen.getByRole('radio', { name: /Unlisted/ })).toBeChecked()
    expect(screen.getByRole('radio', { name: /Public/ })).not.toBeChecked()
  })

  it('sin initialDraft el editor arranca vacío (flujo f10 intacto)', () => {
    renderEditor()
    expect(screen.getByRole('textbox', { name: 'Title' })).toHaveValue('')
    expect(screen.getByRole('textbox', { name: 'Story' })).toHaveValue('')
  })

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
