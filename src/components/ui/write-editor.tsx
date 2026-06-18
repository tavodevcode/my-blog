'use client'

import { ArrowLeft, Check, X } from 'lucide-react'
import { useLocale, useTranslations } from 'next-intl'
import Image from 'next/image'
import { useActionState, useLayoutEffect, useRef, useState } from 'react'
import { UserMenu } from '@/components/layout/user-menu'
import { Button } from '@/components/ui/button'
import { CoverImagePicker } from '@/components/ui/cover-image-picker'
import { EditorToolbar } from '@/components/ui/editor-toolbar'
import { MarkdownContent } from '@/components/ui/markdown-content'
import { MobileEditorToolbar } from '@/components/ui/mobile-editor-toolbar'
import { PublishDatePicker } from '@/components/ui/publish-date-picker'
import { TopicTagPicker } from '@/components/ui/topic-tag-picker'
import { TransitionLink } from '@/components/ui/transition-link'
import { publishPost, saveDraft, type EditorFormState, type PostVisibility } from '@/lib/actions/posts'
import { applyCommand, type MarkdownCommand } from '@/lib/editor/markdown-insert'
import { readingTimeMinutes } from '@/lib/reading-time'
import type { Topic } from '@/lib/queries/get-topics'

// Editor /write fiel al frame Mkyd0: Editor Bar propio (sin TopNav) + rule
// + columna editor 760 (tabs Write|Preview, título Playfair 44, cuerpo
// Inter 17, cover dropzone) + sidebar Story settings 320. El botón secondary
// del Editor Bar dice "Save draft" (el acceptance exige drafts); la función
// "Preview" del diseño Mkyd0 se materializa como el modo Write|Preview (f44):
// en preview se renderiza el artículo con el MISMO render del reader
// (MarkdownContent, f39) para que coincida con /post/[slug].
// En <768px sigue el frame Mobile/Write (P9L6xs): barra X cerrar + Draft
// saved centrado + Publish 102w, cuerpo 1 columna (título 30, body 16/1.7,
// dropzone 120h) y M Toolbar fija inferior. La sidebar Story settings es
// solo-desktop (el frame mobile no la dibuja); sus inputs siguen en el DOM
// (oculta con max-md:hidden, no desmontada), así que Publish manda la
// visibility seleccionada igualmente — en mobile queda el default public.
// Sin TabBar: pantalla de edición a pantalla completa (route group (editor)).

export interface WriteEditorUser {
  name: string
  avatarUrl: string | null
}

// Draft existente precargado por /write?draft= (f18, "Edit draft" del
// dashboard): el editor arranca con sus valores y el hidden draftId apunta
// a él desde el primer render, así Save draft/Publish actualizan en vez de
// crear un post nuevo.
export interface WriteEditorInitialDraft {
  id: string
  title: string
  body: string
  cover: string | null
  topics: Topic[]
  visibility: PostVisibility
}

export interface WriteEditorProps {
  user: WriteEditorUser
  topics: Topic[]
  coverOptions: string[]
  /** id del autor: raíz de su carpeta covers/<uid>/ en Storage (f42). */
  userId: string
  initialDraft?: WriteEditorInitialDraft
}

const INITIAL_STATE: EditorFormState = { error: null, draftId: null, savedAt: null }

// Modo del editor (f44): "write" edita markdown; "preview" muestra el resultado
// final con el MISMO render del artículo (MarkdownContent, f39). El textarea del
// cuerpo NUNCA se desmonta al pasar a preview (se oculta con `hidden`), para que
// formData.get('body') siga llegando en el submit (mismo criterio que la sidebar
// solo-desktop con max-md:hidden).
type EditorMode = 'write' | 'preview'

// Las pestañas llevan la CLAVE i18n (forms.write.*); el label lo resuelve
// ModeTabs con su `t`. Mantiene el orden Write|Preview del frame Mkyd0.
const MODE_TABS: ReadonlyArray<{ value: EditorMode, labelKey: 'modeWrite' | 'modePreview' }> = [
  { value: 'write', labelKey: 'modeWrite' },
  { value: 'preview', labelKey: 'modePreview' },
]

// Hora local corta para el Draft Badge ("Borrador guardado 14:35"). Locale-aware
// (f57): el locale activo decide el formato (sin 'en-US'). Solo se renderiza tras
// la action (client-side): sin riesgo de hydration mismatch.
function savedAtLabel (savedAt: string, locale: string): string {
  return new Date(savedAt).toLocaleTimeString(locale, { hour: 'numeric', minute: '2-digit' })
}

function DraftBadge ({ savedAt, locale }: { savedAt: string | null, locale: string }) {
  const t = useTranslations('forms.write')
  return (
    <span className='flex items-center gap-1.5 font-caption text-[13px] text-text-muted'>
      {savedAt !== null && <Check aria-hidden='true' className='h-3.5 w-3.5' />}
      {savedAt === null ? t('draft') : t('draftSaved', { time: savedAtLabel(savedAt, locale) })}
    </span>
  )
}

function SettingsLabel ({ children }: { children: React.ReactNode }) {
  return (
    <span className='font-caption text-xs font-medium tracking-[0.5px] text-text-muted'>
      {children}
    </span>
  )
}

// Tabs Write | Preview (f44) en la cabecera de la columna del editor. Mismo
// lenguaje visual que los tabs del producto (LibraryTabs N5LvLh): Geist 14/600,
// activo subrayado 2px accent-primary, inactivo text-muted; rule inferior que
// rellena el ancho. role=tablist/tab + aria-selected para accesibilidad.
function ModeTabs ({ mode, onChange }: { mode: EditorMode, onChange: (mode: EditorMode) => void }) {
  const t = useTranslations('forms.write')
  return (
    <div role='tablist' aria-label={t('modeLabel')} className='flex items-end'>
      {MODE_TABS.map((tab) => {
        const active = mode === tab.value
        return (
          <div key={tab.value} className='flex flex-col gap-2 pr-7'>
            <button
              type='button'
              role='tab'
              aria-selected={active}
              onClick={() => onChange(tab.value)}
              className={`text-left font-caption text-sm outline-none transition-colors ${
                active ? 'font-semibold text-text-primary' : 'text-text-muted hover:text-text-secondary'
              }`}
            >
              {t(tab.labelKey)}
            </button>
            <span
              aria-hidden='true'
              className={`h-0.5 w-full ${active ? 'bg-accent-primary' : 'bg-transparent'}`}
            />
          </div>
        )
      })}
      <div className='mb-px flex-1 border-b border-border-subtle' />
    </div>
  )
}

export function WriteEditor ({ user, topics, coverOptions, userId, initialDraft }: WriteEditorProps) {
  const t = useTranslations('forms.write')
  // El "~N min read" del footer reusa el mismo mensaje ICU que las cards
  // (cards.readingTimeApprox), no se duplica el plural en write-editor.
  const tCards = useTranslations('cards')
  const locale = useLocale()
  const [saveState, saveAction, savePending] = useActionState(saveDraft, INITIAL_STATE)
  const [publishState, publishAction, publishPending] = useActionState(publishPost, INITIAL_STATE)

  // Título y cuerpo CONTROLADOS a propósito: al completar una form action,
  // React 19 resetea los campos no controlados y "Save draft" vaciaría el
  // editor. Controlados, el texto sobrevive al guardado y a los errores.
  const [title, setTitle] = useState(initialDraft?.title ?? '')
  const [body, setBody] = useState(initialDraft?.body ?? '')
  const [cover, setCover] = useState<string | null>(initialDraft?.cover ?? null)
  const [selectedTopics, setSelectedTopics] = useState<Topic[]>(initialDraft?.topics ?? [])
  // Visibility (f40) CONTROLADA por el mismo motivo que título/cuerpo: tras una
  // form action React 19 resetea los campos no controlados; controlada, la
  // elección Public/Unlisted sobrevive a Save draft y a los errores. Precarga
  // la visibilidad del draft al editar (getDraftForEdit la incluye).
  const [visibility, setVisibility] = useState<PostVisibility>(initialDraft?.visibility ?? 'public')
  // Publish date (f41, control f45): vacío = "Publish now" (publica al instante);
  // una fecha/hora futura programa el post (published_at futura, no visible para
  // anon hasta su fecha — el dueño sí lo ve). CONTROLADO como el resto: tras una
  // form action React 19 resetea los campos no controlados y se perdería la
  // elección. Los drafts no llevan fecha (getDraftForEdit no la trae), así que al
  // editar un draft el control arranca vacío — el usuario reelige al publicar. El
  // value es hora LOCAL sin zona 'YYYY-MM-DDTHH:mm' (lo emite PublishDatePicker en
  // un hidden name="publishAt"); la server action lo interpreta en la zona del
  // servidor (mismo criterio que formatPostDate con published_at).
  const [publishAt, setPublishAt] = useState('')

  // Modo Write/Preview (f44). NO se persiste ni viaja al form: es estado de UI
  // local. Todo lo demás (title/body/cover/topics/visibility/publishAt) es
  // estado controlado y sobrevive al cambio de modo sin perderse.
  const [mode, setMode] = useState<EditorMode>('write')
  const isPreview = mode === 'preview'

  // Toolbar funcional (f39): la inserción de markdown opera sobre la selección
  // del textarea del cuerpo. Tras setBody, React re-renderiza el textarea
  // controlado y pierde la selección; se restaura en un layout effect a partir
  // de la selección que el helper devuelve (guardada en pendingSelectionRef).
  const bodyRef = useRef<HTMLTextAreaElement>(null)
  const pendingSelectionRef = useRef<{ start: number, end: number } | null>(null)

  useLayoutEffect(() => {
    const pending = pendingSelectionRef.current
    const textarea = bodyRef.current
    if (pending === null || textarea === null) return
    pendingSelectionRef.current = null
    textarea.focus()
    textarea.setSelectionRange(pending.start, pending.end)
  }, [body])

  function handleCommand (command: MarkdownCommand): void {
    const textarea = bodyRef.current
    if (textarea === null) return
    const { value, selectionStart, selectionEnd } = textarea
    const result = applyCommand(command, value, selectionStart, selectionEnd)
    pendingSelectionRef.current = { start: result.selectionStart, end: result.selectionEnd }
    setBody(result.value)
  }

  const pending = savePending || publishPending
  const error = publishState.error ?? saveState.error
  const wordCount = body.trim() === '' ? 0 : body.trim().split(/\s+/).length

  // El contenedor raíz NO es el <form>: la Editor Bar monta el UserMenu (f47),
  // que tiene su propio <form action={signOut}> para Sign out. Si la barra
  // estuviese dentro del <form action={publishAction}> habría <form> anidado
  // (error de hidratación "<form> cannot be a descendant of <form>", f50). Por
  // eso el form de publicar (id="write-form") envuelve SOLO los inputs (hidden +
  // editor + sidebar), fuera de la barra; los botones Publish/Save draft viven
  // en la barra y se asocian al form con el atributo nativo form="write-form".
  return (
    <div className='flex min-h-dvh flex-col'>
      {/* ── Editor Bar (U6NGn): space-between, padding [18,64]; en <768px es
          la M Write Bar de P9L6xs: X cerrar + Draft saved centrado + Publish.
          El editor vive en el route group (editor) (layout passthrough): NO
          monta TopNav/MobileNav, así que su chrome de navegación va aquí (f47).
          Volver al dashboard: en desktop un back link "← Dashboard" antes del
          logo (extensión coherente con Mkyd0, igual criterio que el UserMenu de
          la f37, sin frame de dropdown); en mobile la X "Close editor" apunta a
          /dashboard (P9L6xs). El logo gusblog sigue enlazando a home. El avatar
          es el UserMenu real (f37): Dashboard/Your Library/Settings/Sign out. ── */}
      <header className='relative flex items-center justify-between px-16 py-[18px] max-md:px-4 max-md:py-3'>
        <div className='flex items-center gap-4'>
          <TransitionLink
            href='/dashboard'
            aria-label={t('closeEditor')}
            className='hidden text-text-primary max-md:flex'
          >
            <X aria-hidden='true' className='h-[22px] w-[22px]' />
          </TransitionLink>
          <TransitionLink
            href='/dashboard'
            className='flex items-center gap-1.5 font-caption text-sm text-text-secondary transition-colors hover:text-text-primary max-md:hidden'
          >
            <ArrowLeft aria-hidden='true' className='h-[18px] w-[18px]' />
            {t('backToDashboard')}
          </TransitionLink>
          <TransitionLink href='/' className='font-heading text-[22px] font-bold text-text-primary max-md:hidden'>
            gusblog
          </TransitionLink>
          {/* En mobile el badge va centrado real (absolute), como el logo del MobileNav. */}
          <span className='max-md:absolute max-md:left-1/2 max-md:-translate-x-1/2'>
            <DraftBadge savedAt={saveState.savedAt} locale={locale} />
          </span>
        </div>
        {/* Publish y Save draft están FUERA del <form id="write-form"> (viven en
            la barra para no anidar el form del UserMenu), así que se asocian a él
            con el atributo nativo form="write-form": Publish dispara su action
            (publishAction); Save draft añade formAction={saveAction} para
            sobrescribirla. Button propaga estas props nativas al <button>. */}
        <div className='flex items-center gap-3.5'>
          <Button
            type='submit'
            form='write-form'
            variant='secondary'
            formAction={saveAction}
            disabled={pending}
            className='h-[42px] w-[106px] px-0 max-md:hidden'
          >
            {t('saveDraft')}
          </Button>
          <Button type='submit' form='write-form' disabled={pending} className='h-[42px] w-[102px] px-0'>
            {t('publish')}
          </Button>
          <span className='flex max-md:hidden'>
            <UserMenu name={user.name} avatarUrl={user.avatarUrl} />
          </span>
        </div>
      </header>
      <div aria-hidden='true' className='h-px w-full bg-border-subtle max-md:hidden' />

      {/* El <form> de publicar arranca aquí (después de la barra) y envuelve solo
          los inputs: hidden + contenido del editor + sidebar + M Toolbar. */}
      <form id='write-form' action={publishAction} aria-label={t('formLabel')} className='flex flex-1 flex-col'>
        <input type='hidden' name='draftId' value={saveState.draftId ?? initialDraft?.id ?? ''} />
        <input type='hidden' name='cover' value={cover ?? ''} />
        {selectedTopics.map((topic) => (
          <input key={topic.id} type='hidden' name='topicIds' value={topic.id} />
        ))}

        {/* ── Editor Content (SB7Si): center, gap 56, padding [48,80,64,120];
          en <768px es el M Write Body: 1 columna, gap 18, padding 20 +
          espacio inferior para la M Toolbar fija ── */}
        <div className='flex flex-1 justify-center gap-14 pb-16 pl-[120px] pr-20 pt-12 max-md:p-5 max-md:pb-28'>
          <div className='flex w-[760px] flex-col gap-8 max-md:w-full max-md:gap-[18px]'>
            {/* Tabs Write|Preview (f44) en lugar de la toolbar; la toolbar de
              formato solo tiene sentido escribiendo, así que vive bajo Write. */}
            <ModeTabs mode={mode} onChange={setMode} />
            <EditorToolbar onCommand={handleCommand} className={isPreview ? 'hidden' : 'max-md:hidden'} />

            {error !== null && (
              <p
                role='alert'
                className='self-start rounded-full bg-accent-secondary px-[18px] py-2 font-caption text-xs text-text-primary'
              >
                {error}
              </p>
            )}

            {/* Modo Write: campos reales del editor. NO se desmontan en preview
              (se ocultan con `hidden`) para que el textarea name='body' siga en
              el form y formData.get('body') llegue al submit. */}
            <div className={`flex flex-col gap-8 max-md:gap-[18px] ${isPreview ? 'hidden' : ''}`}>
              <textarea
                name='title'
                aria-label={t('titleLabel')}
                placeholder={t('titlePlaceholder')}
                rows={1}
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                className='w-full resize-none overflow-hidden bg-transparent font-heading text-[44px] font-bold leading-[1.15] text-text-primary outline-none [field-sizing:content] placeholder:text-text-muted max-md:text-[30px] max-md:leading-[1.2]'
              />

              <textarea
                ref={bodyRef}
                name='body'
                aria-label={t('storyLabel')}
                placeholder={t('storyPlaceholder')}
                rows={6}
                value={body}
                onChange={(event) => setBody(event.target.value)}
                className='w-full resize-none bg-transparent font-body text-[17px] leading-[1.7] text-text-primary outline-none [field-sizing:content] placeholder:text-text-muted max-md:text-base'
              />

              <CoverImagePicker options={coverOptions} value={cover} onChange={setCover} uid={userId} />
            </div>

            {/* Modo Preview (f44): el artículo tal como se publicará. Título con
              la tipografía del Article Header (Playfair, b7LwnQ) + cuerpo con el
              MISMO render seguro del artículo (MarkdownContent, f39). Mismo ancho
              que /post/[slug] (w-[720px]) para que coincida visualmente. Render
              seguro heredado: un <script> en el body queda como texto, no ejecuta. */}
            {isPreview && (
              <div aria-label={t('previewLabel')} className='flex w-[720px] max-w-full flex-col gap-7 max-md:w-full max-md:gap-5'>
                <h1 className='font-heading text-5xl font-bold leading-[1.15] text-text-primary max-md:text-[30px] max-md:leading-[1.18]'>
                  {title.trim() === '' ? t('untitledStory') : title}
                </h1>
                <MarkdownContent content={body} />
              </div>
            )}
          </div>

          {/* ── Settings Sidebar: surface-card + grain, radius-xl, sombra.
            Solo-desktop: el frame P9L6xs no la dibuja (los inputs siguen en
            el DOM y el submit manda visibility=public) ── */}
          <aside
            aria-label={t('settingsLabel')}
            className='flex w-80 flex-col gap-6 self-start rounded-xl bg-surface-card bg-[url(/images/paper-grain.png)] bg-blend-multiply p-6 shadow-featured max-md:hidden'
          >
            <h2 className='font-heading text-xl font-bold text-text-primary'>{t('settingsHeading')}</h2>

            <div className='flex flex-col gap-3'>
              <SettingsLabel>{t('tagsLabel')}</SettingsLabel>
              <TopicTagPicker
                topics={topics}
                selected={selectedTopics}
                onAdd={(topic) => setSelectedTopics((current) => [...current, topic])}
                onRemove={(topicId) =>
                  setSelectedTopics((current) => current.filter((topic) => topic.id !== topicId))}
              />
            </div>

            <fieldset className='flex flex-col gap-3'>
              <legend className='contents'>
                <SettingsLabel>{t('visibilityLabel')}</SettingsLabel>
              </legend>
              <label className='flex items-start gap-2.5'>
                <input
                  type='radio'
                  name='visibility'
                  value='public'
                  checked={visibility === 'public'}
                  onChange={() => setVisibility('public')}
                  className='mt-0.5 h-4 w-4 accent-accent-primary'
                />
                <span className='flex flex-col gap-0.5'>
                  <span className='font-body text-sm font-semibold text-text-primary'>{t('visibilityPublic')}</span>
                  <span className='font-caption text-xs text-text-muted'>
                    {t('visibilityPublicHint')}
                  </span>
                </span>
              </label>
              <label className='flex items-start gap-2.5'>
                <input
                  type='radio'
                  name='visibility'
                  value='unlisted'
                  checked={visibility === 'unlisted'}
                  onChange={() => setVisibility('unlisted')}
                  className='mt-0.5 h-4 w-4 accent-accent-primary'
                />
                <span className='flex flex-col gap-0.5'>
                  <span className='font-body text-sm font-semibold text-text-primary'>{t('visibilityUnlisted')}</span>
                  <span className='font-caption text-xs text-text-muted'>
                    {t('visibilityUnlistedHint')}
                  </span>
                </span>
              </label>
            </fieldset>

            {/* Date picker custom (f45) fiel al componente Pencil "Date Picker —
              Usage" (a4Ghe2): trigger píldora + popover calendario. Reemplaza el
              <input datetime-local> de la f41 conservando su contrato: produce el
              campo del form name="publishAt" con value 'YYYY-MM-DDTHH:mm' local
              (vacío = "Publish now") y la ayuda "Publishes now"/"Scheduled for
              later". El estado publishAt sigue CONTROLADO aquí (sobrevive a las
              form actions de React 19). */}
            <PublishDatePicker value={publishAt} onChange={setPublishAt} />

            <div aria-hidden='true' className='h-px w-full bg-border-subtle' />

            {/* Plurales ICU (f57): palabras vía forms.write.words y el "~N min read"
                vía cards.readingTimeApprox (la variante con ~), correctos en es/en. */}
            <div className='flex items-center justify-between font-caption text-xs text-text-muted'>
              <span>{t('words', { count: wordCount })}</span>
              <span>{tCards('readingTimeApprox', { count: readingTimeMinutes(body) })}</span>
            </div>

            <div className='relative h-[170px] overflow-hidden rounded-lg border-[1.5px] border-crayon shadow-crayon'>
              <Image
                src='/images/generated-1781129667390.png'
                alt=''
                fill
                sizes='320px'
                className='object-cover'
              />
            </div>
          </aside>
        </div>

        {/* M Toolbar de formato (P9L6xs): solo en modo write — en preview no hay
            textarea sobre el que operar. */}
        {!isPreview && <MobileEditorToolbar onCommand={handleCommand} />}
      </form>
    </div>
  )
}
