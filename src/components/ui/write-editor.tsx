'use client'

import { Check, X } from 'lucide-react'
import Image from 'next/image'
import { useActionState, useLayoutEffect, useRef, useState } from 'react'
import { Avatar } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import { CoverImagePicker } from '@/components/ui/cover-image-picker'
import { EditorToolbar } from '@/components/ui/editor-toolbar'
import { MobileEditorToolbar } from '@/components/ui/mobile-editor-toolbar'
import { TopicTagPicker } from '@/components/ui/topic-tag-picker'
import { TransitionLink } from '@/components/ui/transition-link'
import { publishPost, saveDraft, type EditorFormState, type PostVisibility } from '@/lib/actions/posts'
import { applyCommand, type MarkdownCommand } from '@/lib/editor/markdown-insert'
import { readingTimeMinutes } from '@/lib/reading-time'
import type { Topic } from '@/lib/queries/get-topics'

// Editor /write fiel al frame Mkyd0: Editor Bar propio (sin TopNav) + rule
// + columna editor 760 (toolbar decorativa, título Playfair 44, cuerpo
// Inter 17, cover dropzone) + sidebar Story settings 320. Desviación
// DOCUMENTADA (progress/explore_write_post.md): el botón secondary del
// diseño dice "Preview"; el acceptance exige drafts y no hay feature de
// preview, así que se renderiza como "Save draft" (mismo estilo/tamaño).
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

// Hora local corta para el Draft Badge ("Draft saved 2:35 PM"). Solo se
// renderiza tras la action (client-side): sin riesgo de hydration mismatch.
function savedAtLabel (savedAt: string): string {
  return new Date(savedAt).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })
}

function DraftBadge ({ savedAt }: { savedAt: string | null }) {
  return (
    <span className='flex items-center gap-1.5 font-caption text-[13px] text-text-muted'>
      {savedAt !== null && <Check aria-hidden='true' className='h-3.5 w-3.5' />}
      {savedAt === null ? 'Draft' : `Draft saved ${savedAtLabel(savedAt)}`}
    </span>
  )
}

// Avatar del Editor Bar (36, ring crayon). Usuarios sin avatar (trigger →
// null): monograma, mismo fallback que el UserMenu del TopNav.
function BarAvatar ({ user }: { user: WriteEditorUser }) {
  if (user.avatarUrl !== null) {
    return <Avatar src={user.avatarUrl} alt={user.name} outlined />
  }
  return (
    <span
      title={user.name}
      className='flex h-9 w-9 items-center justify-center rounded-full border-[1.5px] border-crayon bg-accent-secondary font-heading text-base font-bold text-text-primary'
    >
      {user.name.charAt(0).toUpperCase()}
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

export function WriteEditor ({ user, topics, coverOptions, userId, initialDraft }: WriteEditorProps) {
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
  // Publish date (f41): vacío = "Publish now" (publica al instante); una
  // fecha/hora futura programa el post (published_at futura, no visible para
  // anon hasta su fecha — el dueño sí lo ve). CONTROLADO como el resto: tras
  // una form action React 19 resetea los campos no controlados y se perdería
  // la elección. Los drafts no llevan fecha (getDraftForEdit no la trae), así
  // que al editar un draft el control arranca vacío — el usuario reelige al
  // publicar. El value del input datetime-local es hora LOCAL sin zona; la
  // server action lo interpreta en la zona del servidor (mismo criterio que
  // formatPostDate con published_at).
  const [publishAt, setPublishAt] = useState('')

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

  return (
    <form action={publishAction} aria-label='Write a story' className='flex min-h-dvh flex-col'>
      <input type='hidden' name='draftId' value={saveState.draftId ?? initialDraft?.id ?? ''} />
      <input type='hidden' name='cover' value={cover ?? ''} />
      {selectedTopics.map((topic) => (
        <input key={topic.id} type='hidden' name='topicIds' value={topic.id} />
      ))}

      {/* ── Editor Bar (U6NGn): space-between, padding [18,64]; en <768px es
          la M Write Bar de P9L6xs: X cerrar + Draft saved centrado + Publish ── */}
      <header className='relative flex items-center justify-between px-16 py-[18px] max-md:px-4 max-md:py-3'>
        <div className='flex items-center gap-4'>
          <TransitionLink
            href='/'
            aria-label='Close editor'
            className='hidden text-text-primary max-md:flex'
          >
            <X aria-hidden='true' className='h-[22px] w-[22px]' />
          </TransitionLink>
          <TransitionLink href='/' className='font-heading text-[22px] font-bold text-text-primary max-md:hidden'>
            gusblog
          </TransitionLink>
          {/* En mobile el badge va centrado real (absolute), como el logo del MobileNav. */}
          <span className='max-md:absolute max-md:left-1/2 max-md:-translate-x-1/2'>
            <DraftBadge savedAt={saveState.savedAt} />
          </span>
        </div>
        <div className='flex items-center gap-3.5'>
          <Button
            type='submit'
            variant='secondary'
            formAction={saveAction}
            disabled={pending}
            className='h-[42px] w-[106px] px-0 max-md:hidden'
          >
            Save draft
          </Button>
          <Button type='submit' disabled={pending} className='h-[42px] w-[102px] px-0'>
            Publish
          </Button>
          <span className='flex max-md:hidden'>
            <BarAvatar user={user} />
          </span>
        </div>
      </header>
      <div aria-hidden='true' className='h-px w-full bg-border-subtle max-md:hidden' />

      {/* ── Editor Content (SB7Si): center, gap 56, padding [48,80,64,120];
          en <768px es el M Write Body: 1 columna, gap 18, padding 20 +
          espacio inferior para la M Toolbar fija ── */}
      <div className='flex flex-1 justify-center gap-14 pb-16 pl-[120px] pr-20 pt-12 max-md:p-5 max-md:pb-28'>
        <div className='flex w-[760px] flex-col gap-8 max-md:w-full max-md:gap-[18px]'>
          <EditorToolbar onCommand={handleCommand} className='max-md:hidden' />

          {error !== null && (
            <p
              role='alert'
              className='self-start rounded-full bg-accent-secondary px-[18px] py-2 font-caption text-xs text-text-primary'
            >
              {error}
            </p>
          )}

          <textarea
            name='title'
            aria-label='Title'
            placeholder='Give your story a title'
            rows={1}
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            className='w-full resize-none overflow-hidden bg-transparent font-heading text-[44px] font-bold leading-[1.15] text-text-primary outline-none [field-sizing:content] placeholder:text-text-muted max-md:text-[30px] max-md:leading-[1.2]'
          />

          <textarea
            ref={bodyRef}
            name='body'
            aria-label='Story'
            placeholder='Tell your story…'
            rows={6}
            value={body}
            onChange={(event) => setBody(event.target.value)}
            className='w-full resize-none bg-transparent font-body text-[17px] leading-[1.7] text-text-primary outline-none [field-sizing:content] placeholder:text-text-muted max-md:text-base'
          />

          <CoverImagePicker options={coverOptions} value={cover} onChange={setCover} uid={userId} />
        </div>

        {/* ── Settings Sidebar: surface-card + grain, radius-xl, sombra.
            Solo-desktop: el frame P9L6xs no la dibuja (los inputs siguen en
            el DOM y el submit manda visibility=public) ── */}
        <aside
          aria-label='Story settings'
          className='flex w-80 flex-col gap-6 self-start rounded-xl bg-surface-card bg-[url(/images/paper-grain.png)] bg-blend-multiply p-6 shadow-featured max-md:hidden'
        >
          <h2 className='font-heading text-xl font-bold text-text-primary'>Story settings</h2>

          <div className='flex flex-col gap-3'>
            <SettingsLabel>TAGS</SettingsLabel>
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
              <SettingsLabel>VISIBILITY</SettingsLabel>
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
                <span className='font-body text-sm font-semibold text-text-primary'>Public</span>
                <span className='font-caption text-xs text-text-muted'>
                  Anyone can read this story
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
                <span className='font-body text-sm font-semibold text-text-primary'>Unlisted</span>
                <span className='font-caption text-xs text-text-muted'>
                  Only people with the link
                </span>
              </span>
            </label>
          </fieldset>

          <div className='flex flex-col gap-3'>
            <SettingsLabel>PUBLISH DATE</SettingsLabel>
            {/* Control real (f41): vacío = "Publish now" (al instante); una
                fecha/hora futura programa el post. Mismo contenedor del frame
                (border-subtle, radius, Calendar icon nativo del input). */}
            <input
              type='datetime-local'
              name='publishAt'
              aria-label='Publish date'
              value={publishAt}
              onChange={(event) => setPublishAt(event.target.value)}
              className='w-full rounded-md border border-border-subtle bg-surface-input px-3.5 py-2.5 font-body text-sm text-text-primary outline-none placeholder:text-text-muted'
            />
            <span className='font-caption text-xs text-text-muted'>
              {publishAt === '' ? 'Publishes now' : 'Scheduled for later'}
            </span>
          </div>

          <div aria-hidden='true' className='h-px w-full bg-border-subtle' />

          <div className='flex items-center justify-between font-caption text-xs text-text-muted'>
            <span>{wordCount} words</span>
            <span>~{readingTimeMinutes(body)} min read</span>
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

      <MobileEditorToolbar onCommand={handleCommand} />
    </form>
  )
}
