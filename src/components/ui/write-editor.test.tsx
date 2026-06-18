import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { renderWithIntl } from '@/test/render-intl'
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

// El avatar del Editor Bar es ahora el UserMenu real (f47), cuyo "Sign out"
// dispara la Server Action signOut: se mockea para poder renderizarlo.
vi.mock('@/lib/actions/auth', () => ({
  signOut: vi.fn(),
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
  // El Editor Bar monta el UserMenu (f47), que usa useTranslations → necesita
  // NextIntlClientProvider (es por defecto).
  return renderWithIntl(<WriteEditor user={USER} userId={USER_ID} topics={TOPICS} coverOptions={COVERS} />)
}

// Programa una fecha inequívocamente futura con el date picker custom (f45):
// abre el popover, avanza 12 meses (año siguiente → siempre futuro,
// independiente del día actual del runner), elige el día 15 (existe en todo mes)
// y confirma con "Set date". Devuelve el value 'YYYY-MM-DD15T09:00' resultante
// (hora por defecto 09:00). `scope` es la sidebar Story settings.
async function scheduleFutureDate (user: ReturnType<typeof userEvent.setup>, scope: HTMLElement): Promise<string> {
  await user.click(within(scope).getByRole('button', { name: 'Fecha de publicación' }))
  for (let i = 0; i < 12; i++) {
    await user.click(screen.getByRole('button', { name: 'Mes siguiente' }))
  }
  // El día 15 del mes visible (el grid expone cada día como botón con su fecha
  // legible; el 15 siempre existe). Se localiza por el número al INICIO del
  // aria-label ("15 de junio de 2026"), sin recomputar el mes en el test.
  const grid = screen.getByRole('grid')
  await user.click(within(grid).getByRole('button', { name: /^15 / }))
  await user.click(screen.getByRole('button', { name: 'Fijar fecha' }))
  return scope.querySelector('input[name="publishAt"]')?.getAttribute('value') ?? ''
}

describe('WriteEditor', () => {
  beforeEach(() => {
    saveDraftMock.mockReset()
    publishPostMock.mockReset()
  })

  it('renderiza el Editor Bar de Mkyd0: logo a /, badge Draft, Save draft, Publish y avatar', () => {
    renderEditor()
    expect(screen.getByRole('link', { name: 'gusblog' })).toHaveAttribute('href', '/')
    expect(screen.getByText('Borrador')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Guardar borrador' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Publicar' })).toBeInTheDocument()
    // El avatar es ahora el botón del UserMenu (f47); la imagen sigue presente.
    expect(screen.getByRole('img', { name: 'Maya Linde' })).toBeInTheDocument()
  })

  // ── Chrome del editor (f47): volver al dashboard + UserMenu ──
  it('tiene un back link a /dashboard en el Editor Bar (desktop, fiel a Mkyd0)', () => {
    renderEditor()
    const back = screen.getByRole('link', { name: 'Panel' })
    expect(back).toHaveAttribute('href', '/dashboard')
    // Solo-desktop: en mobile la salida al dashboard la cubre la X (abajo).
    expect(back).toHaveClass('max-md:hidden')
  })

  it('el avatar del Editor Bar es el UserMenu real (f37): abre Dashboard, Your Library, Settings y Sign out', async () => {
    const user = userEvent.setup()
    renderEditor()

    const trigger = screen.getByRole('button', { name: 'Menú de cuenta de Maya Linde' })
    expect(trigger).toHaveAttribute('aria-haspopup', 'menu')
    expect(trigger).toHaveAttribute('aria-expanded', 'false')

    await user.click(trigger)
    expect(trigger).toHaveAttribute('aria-expanded', 'true')

    // El UserMenu se traduce (feature 56): Panel/Tu biblioteca/Ajustes/Cerrar sesión.
    const items = screen.getAllByRole('menuitem')
    expect(items).toHaveLength(4)
    expect(items[0]).toHaveTextContent('Panel')
    expect(items[0]).toHaveAttribute('href', '/dashboard')
    expect(items[1]).toHaveTextContent('Tu biblioteca')
    expect(items[1]).toHaveAttribute('href', '/library')
    expect(items[2]).toHaveTextContent('Ajustes')
    expect(items[2]).toHaveAttribute('href', '/settings')
    expect(items[3]).toHaveTextContent('Cerrar sesión')

    // Esc cierra el menú (accesibilidad heredada del UserMenu).
    await user.keyboard('{Escape}')
    expect(screen.queryByRole('menu')).toBeNull()
  }, 15000)

  it('en mobile (P9L6xs): X cierra a /dashboard, logo/Save draft/avatar solo-desktop y badge centrado', () => {
    renderEditor()
    const close = screen.getByRole('link', { name: 'Cerrar editor' })
    expect(close).toHaveAttribute('href', '/dashboard')
    expect(close).toHaveClass('hidden', 'max-md:flex')
    expect(screen.getByRole('link', { name: 'gusblog' })).toHaveClass('max-md:hidden')
    expect(screen.getByRole('link', { name: 'Panel' })).toHaveClass('max-md:hidden')
    expect(screen.getByRole('button', { name: 'Guardar borrador' })).toHaveClass('max-md:hidden')
    // El UserMenu del editor es solo-desktop (su contenedor max-md:hidden); en
    // mobile el acceso al dashboard lo cubre la X.
    expect(screen.getByRole('button', { name: 'Menú de cuenta de Maya Linde' }).closest('span'))
      .toHaveClass('max-md:hidden')
    expect(screen.getByText('Borrador').parentElement)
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
    const aside = screen.getByRole('complementary', { name: 'Ajustes de la historia' })
    expect(aside).toHaveClass('max-md:hidden')
    expect(within(aside).getByRole('radio', { name: /Pública/ })).toBeChecked()
  })

  it('el radio Unlisted está habilitado (f40) y arranca sin marcar; Public es el default', () => {
    renderEditor()
    const aside = screen.getByRole('complementary', { name: 'Ajustes de la historia' })
    const unlisted = within(aside).getByRole('radio', { name: /No listada/ })
    expect(unlisted).toBeEnabled()
    expect(unlisted).not.toBeChecked()
    expect(within(aside).getByRole('radio', { name: /Pública/ })).toBeChecked()
  })

  it('al elegir Unlisted, Publish envía visibility=unlisted a la action', async () => {
    publishPostMock.mockResolvedValue({
      error: 'Pick at least one tag so readers can find your story.',
      draftId: null,
      savedAt: null,
    })
    const user = userEvent.setup()
    renderEditor()

    await user.click(screen.getByRole('textbox', { name: 'Título' }))
    await user.paste('La panadería')
    await user.click(screen.getByRole('radio', { name: /No listada/ }))
    expect(screen.getByRole('radio', { name: /No listada/ })).toBeChecked()

    await user.click(screen.getByRole('button', { name: 'Publicar' }))
    await screen.findByRole('alert')

    const formData = publishPostMock.mock.calls[0]?.[1]
    expect(formData?.get('visibility')).toBe('unlisted')
  }, 15000)

  it('expone título y cuerpo como campos accesibles dentro del form', () => {
    renderEditor()
    const form = screen.getByRole('form', { name: 'Escribir una historia' })
    expect(within(form).getByRole('textbox', { name: 'Título' })).toHaveAttribute('name', 'title')
    expect(within(form).getByRole('textbox', { name: 'Historia' })).toHaveAttribute('name', 'body')
  })

  // ── f50: estructura sin <form> anidado ──
  it('Publish y Save draft están FUERA del form de publicar y se asocian con form="write-form"', async () => {
    const user = userEvent.setup()
    renderEditor()
    const form = screen.getByRole('form', { name: 'Escribir una historia' })
    expect(form).toHaveAttribute('id', 'write-form')

    const publish = screen.getByRole('button', { name: 'Publicar' })
    const saveDraft = screen.getByRole('button', { name: 'Guardar borrador' })
    // Viven en la barra (header), no dentro del <form>...
    expect(form).not.toContainElement(publish)
    expect(form).not.toContainElement(saveDraft)
    // ...pero quedan asociados a él por el atributo nativo form="write-form".
    expect(publish).toHaveAttribute('form', 'write-form')
    expect(saveDraft).toHaveAttribute('form', 'write-form')

    // Y siguen disparando sus actions: Save draft con su formAction; Publish con
    // el action del form. (Mocks: cualquier respuesta sirve para verificar la
    // llamada.)
    saveDraftMock.mockResolvedValue({ error: 'forced', draftId: null, savedAt: null })
    await user.click(saveDraft)
    expect(saveDraftMock).toHaveBeenCalledTimes(1)
  }, 15000)

  it('el <form> del Sign out (UserMenu) NO queda anidado dentro del form de publicar (f50)', async () => {
    const user = userEvent.setup()
    const { container } = renderEditor()
    const publishForm = screen.getByRole('form', { name: 'Escribir una historia' })

    // El editor declara exactamente UN form propio (el de publicar) en reposo;
    // el del UserMenu solo se monta al abrir el menú.
    expect(container.querySelectorAll('form')).toHaveLength(1)

    await user.click(screen.getByRole('button', { name: 'Menú de cuenta de Maya Linde' }))
    const signOut = screen.getByRole('menuitem', { name: 'Cerrar sesión' })
    const signOutForm = signOut.closest('form')
    expect(signOutForm).not.toBeNull()
    // El form de Sign out NO es descendiente del form de publicar (HTML válido).
    expect(publishForm).not.toContainElement(signOut)
    expect(publishForm.querySelector('form')).toBeNull()
  }, 15000)

  it('el sidebar muestra Story settings con ambas visibilidades y el date picker (f41/f45)', () => {
    renderEditor()
    const aside = screen.getByRole('complementary', { name: 'Ajustes de la historia' })
    expect(within(aside).getByRole('heading', { name: 'Ajustes de la historia' })).toBeInTheDocument()
    expect(within(aside).getByRole('radio', { name: /Pública/ })).toBeChecked()
    expect(within(aside).getByRole('radio', { name: /No listada/ })).toBeEnabled()

    // Publish date (f45): el control es ahora el date picker custom — un trigger
    // píldora localizable por aria-label="Publish date" que arranca en "Publish
    // now", con el campo hidden name="publishAt" vacío y la ayuda "Publishes now".
    const trigger = within(aside).getByRole('button', { name: 'Fecha de publicación' })
    expect(trigger).toHaveTextContent('Publicar ahora')
    expect(trigger).toHaveAttribute('aria-expanded', 'false')
    expect(aside.querySelector('input[name="publishAt"]')).toHaveValue('')
    expect(within(aside).getByText('Se publica ahora')).toBeInTheDocument()
  })

  it('al programar una fecha futura con el picker la ayuda pasa a "Scheduled for later" (f41/f45)', async () => {
    const user = userEvent.setup()
    renderEditor()
    const aside = screen.getByRole('complementary', { name: 'Ajustes de la historia' })

    await scheduleFutureDate(user, aside)

    expect(within(aside).getByText('Programada para más tarde')).toBeInTheDocument()
    expect(within(aside).queryByText('Se publica ahora')).toBeNull()
    // El campo del form lleva un valor futuro 'YYYY-MM-DDTHH:mm' (año siguiente).
    const value = aside.querySelector('input[name="publishAt"]')?.getAttribute('value') ?? ''
    expect(value).toMatch(/^\d{4}-\d{2}-15T09:00$/)
    expect(new Date(value).getTime()).toBeGreaterThan(Date.now())
  }, 15000)

  it('Publish envía publishAt al server action cuando se programa una fecha con el picker (f41/f45)', async () => {
    publishPostMock.mockResolvedValue({ error: 'forced', draftId: null, savedAt: null })
    const user = userEvent.setup()
    renderEditor()
    const aside = screen.getByRole('complementary', { name: 'Ajustes de la historia' })

    const scheduled = await scheduleFutureDate(user, aside)

    await user.click(screen.getByRole('button', { name: 'Publicar' }))
    await screen.findByRole('alert')

    const formData = publishPostMock.mock.calls[0]?.[1]
    expect(formData?.get('publishAt')).toBe(scheduled)
  }, 15000)

  it('las stats son reales: cuenta palabras del cuerpo y estima el min read', async () => {
    const user = userEvent.setup()
    renderEditor()
    expect(screen.getByText('0 palabras')).toBeInTheDocument()

    await user.type(screen.getByRole('textbox', { name: 'Historia' }), 'uno dos tres cuatro cinco')
    expect(screen.getByText('5 palabras')).toBeInTheDocument()
    expect(screen.getByText('~1 min de lectura')).toBeInTheDocument()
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
    await user.click(screen.getByRole('textbox', { name: 'Título' }))
    await user.paste('La panadería')
    await user.click(screen.getByRole('textbox', { name: 'Historia' }))
    await user.paste('El N47 termina en una rotonda.')
    await user.click(screen.getByRole('button', { name: 'Añadir etiqueta' }))
    await user.click(screen.getByRole('menuitem', { name: 'Food' }))
    await user.click(screen.getByRole('button', { name: 'Elegir de la biblioteca' }))
    await user.click(screen.getByRole('button', { name: 'Usar la portada generated-2.png' }))

    await user.click(screen.getByRole('button', { name: 'Guardar borrador' }))

    expect(await screen.findByText(/Borrador guardado/)).toBeInTheDocument()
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

    await user.click(screen.getByRole('textbox', { name: 'Título' }))
    await user.paste('La panadería')
    await user.click(screen.getByRole('button', { name: 'Guardar borrador' }))
    await screen.findByText(/Borrador guardado/)

    // El contenido es controlado: sobrevive al reset de campos que React
    // aplica al completar una form action (regresión cazada por el E2E).
    expect(screen.getByRole('textbox', { name: 'Título' })).toHaveValue('La panadería')

    await user.click(screen.getByRole('button', { name: 'Publicar' }))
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
    renderWithIntl(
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

    expect(screen.getByRole('textbox', { name: 'Título' })).toHaveValue('La panadería del búho')
    expect(screen.getByRole('textbox', { name: 'Historia' })).toHaveValue(
      'El primer horneado es para los conductores.'
    )
    expect(screen.getByRole('img', { name: 'Imagen de portada' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Quitar la etiqueta Food' })).toBeInTheDocument()

    // Guardar SIN tocar nada actualiza el draft existente, no crea otro.
    await user.click(screen.getByRole('button', { name: 'Guardar borrador' }))
    await screen.findByText(/Borrador guardado/)
    const formData = saveDraftMock.mock.calls[0]?.[1]
    expect(formData?.get('draftId')).toBe('draft-9')
    expect(formData?.get('title')).toBe('La panadería del búho')
    expect(formData?.getAll('topicIds')).toEqual([TOPICS[1].id])
  }, 15000)

  it('con initialDraft.visibility unlisted (f40) precarga el radio Unlisted', () => {
    renderWithIntl(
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

    expect(screen.getByRole('radio', { name: /No listada/ })).toBeChecked()
    expect(screen.getByRole('radio', { name: /Pública/ })).not.toBeChecked()
  })

  it('sin initialDraft el editor arranca vacío (flujo f10 intacto)', () => {
    renderEditor()
    expect(screen.getByRole('textbox', { name: 'Título' })).toHaveValue('')
    expect(screen.getByRole('textbox', { name: 'Historia' })).toHaveValue('')
  })

  // ── Modo Write | Preview (f44) ──
  it('arranca en modo Write: tabs Write|Preview con Write activo y el textarea Story visible', () => {
    renderEditor()
    const tablist = screen.getByRole('tablist', { name: 'Modo del editor' })
    expect(within(tablist).getByRole('tab', { name: 'Escribir' })).toHaveAttribute('aria-selected', 'true')
    expect(within(tablist).getByRole('tab', { name: 'Vista previa' })).toHaveAttribute('aria-selected', 'false')
    // El textarea del cuerpo es accesible en write (varios tests lo usan).
    expect(screen.getByRole('textbox', { name: 'Historia' })).toHaveAttribute('name', 'body')
    // En write no se monta el preview del artículo.
    expect(screen.queryByLabelText('Vista previa de la historia')).toBeNull()
  })

  it('al pulsar Preview renderiza el cuerpo markdown con la tipografía del artículo y oculta la toolbar', async () => {
    const user = userEvent.setup()
    renderEditor()

    await user.click(screen.getByRole('textbox', { name: 'Título' }))
    await user.paste('La panadería nocturna')
    await user.click(screen.getByRole('textbox', { name: 'Historia' }))
    await user.paste('Pan **caliente** a las cuatro.\n\n> Para los conductores.')

    await user.click(screen.getByRole('tab', { name: 'Vista previa' }))
    expect(screen.getByRole('tab', { name: 'Vista previa' })).toHaveAttribute('aria-selected', 'true')

    const preview = screen.getByLabelText('Vista previa de la historia')
    // Título con la tipografía del Article Header (Playfair = font-heading).
    const heading = within(preview).getByRole('heading', { name: 'La panadería nocturna' })
    expect(heading).toHaveClass('font-heading')
    // Cuerpo renderizado por MarkdownContent: negrita real + blockquote.
    expect(within(preview).getByText('caliente').tagName).toBe('STRONG')
    expect(within(preview).getByText('Para los conductores.').closest('blockquote')).not.toBeNull()
    // La toolbar de formato deja de mostrarse en preview.
    expect(screen.getByRole('toolbar', { name: 'Formato' })).toHaveClass('hidden')
  }, 15000)

  it('el preview usa el render SEGURO del artículo (f39): un <script> en el cuerpo NO crea un nodo script', async () => {
    const user = userEvent.setup()
    const { container } = renderEditor()

    await user.click(screen.getByRole('textbox', { name: 'Historia' }))
    await user.paste('Hola<script>window.__pwned = true</script>')
    await user.click(screen.getByRole('tab', { name: 'Vista previa' }))

    const preview = screen.getByLabelText('Vista previa de la historia')
    expect(preview).toBeInTheDocument()
    // El HTML crudo queda como TEXTO, nunca como <script> ejecutable.
    expect(container.querySelector('script')).toBeNull()
    expect((window as unknown as { __pwned?: boolean }).__pwned).toBeUndefined()
  }, 15000)

  it('en preview el campo body sigue en el form y conserva el texto al volver a Write', async () => {
    const user = userEvent.setup()
    renderEditor()

    await user.click(screen.getByRole('textbox', { name: 'Historia' }))
    await user.paste('Texto que debe sobrevivir al cambio de modo.')

    await user.click(screen.getByRole('tab', { name: 'Vista previa' }))
    // El textarea name='body' NO se desmonta en preview (sigue en el form para
    // que formData.get('body') llegue en el submit).
    const form = screen.getByRole('form', { name: 'Escribir una historia' })
    const bodyField = form.querySelector('textarea[name="body"]')
    expect(bodyField).not.toBeNull()
    expect(bodyField).toHaveValue('Texto que debe sobrevivir al cambio de modo.')

    // Volver a Write conserva el contenido (estado controlado).
    await user.click(screen.getByRole('tab', { name: 'Escribir' }))
    expect(screen.getByRole('textbox', { name: 'Historia' })).toHaveValue(
      'Texto que debe sobrevivir al cambio de modo.'
    )
  }, 15000)

  it('publicar desde el modo Preview envía el body (no se pierde al cambiar de modo)', async () => {
    publishPostMock.mockResolvedValue({ error: 'forced', draftId: null, savedAt: null })
    const user = userEvent.setup()
    renderEditor()

    await user.click(screen.getByRole('textbox', { name: 'Título' }))
    await user.paste('Una historia')
    await user.click(screen.getByRole('textbox', { name: 'Historia' }))
    await user.paste('Cuerpo en **markdown**.')
    await user.click(screen.getByRole('tab', { name: 'Vista previa' }))

    await user.click(screen.getByRole('button', { name: 'Publicar' }))
    await screen.findByRole('alert')

    const formData = publishPostMock.mock.calls[0]?.[1]
    expect(formData?.get('title')).toBe('Una historia')
    expect(formData?.get('body')).toBe('Cuerpo en **markdown**.')
  }, 15000)

  it('el error de publicar se muestra inline con role alert (patrón f8)', async () => {
    publishPostMock.mockResolvedValue({
      error: 'Your story needs a title before publishing.',
      draftId: null,
      savedAt: null,
    })
    const user = userEvent.setup()
    renderEditor()

    await user.click(screen.getByRole('button', { name: 'Publicar' }))

    const alert = await screen.findByRole('alert')
    expect(alert).toHaveTextContent('Your story needs a title before publishing.')
    expect(screen.getByRole('textbox', { name: 'Título' })).toBeInTheDocument()
  })
})
