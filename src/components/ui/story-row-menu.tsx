'use client'

import { Ellipsis } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { useEffect, useRef, useState, useTransition } from 'react'
import { archivePost, deleteDraft, unarchivePost } from '@/lib/actions/posts'
import { TransitionLink } from '@/components/ui/transition-link'

// Row More del Writer Dashboard (frame Vspox): el icono ellipsis 18 muted de
// cada fila, convertido en menú real (decisión 5 del explore — sin iconos
// muertos). Published → "View story"; draft → "Edit draft" (/write?draft=) y
// "Delete draft" con confirmación accesible inline (role alertdialog +
// Cancel/Delete) — PROHIBIDO window.confirm por conventions. Todas las filas
// (f46): "Archive" si está activa, "Unarchive" si está archivada — archivar es
// reversible, así que NO pide confirmación (a diferencia de Delete draft).
// Mismo patrón de apertura/cierre (Escape + pointerdown fuera) que el UserMenu.

export interface StoryRowMenuStory {
  id: string
  title: string
  slug: string
  status: 'draft' | 'published'
  /** Archivado (f46): NULL = activa (ofrece Archive); no-NULL = archivada (ofrece Unarchive). */
  archived_at: string | null
}

export interface StoryRowMenuProps {
  story: StoryRowMenuStory
}

const MENU_ITEM_CLASSES =
  'w-full rounded-lg px-3 py-2 text-left font-body text-sm text-text-primary hover:bg-surface-primary'

export function StoryRowMenu ({ story }: StoryRowMenuProps) {
  const t = useTranslations('storyMenu')
  const [open, setOpen] = useState(false)
  const [confirming, setConfirming] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [pending, startTransition] = useTransition()
  const containerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return

    function onPointerDown (event: PointerEvent) {
      const container = containerRef.current
      if (container !== null && event.target instanceof Node && !container.contains(event.target)) {
        setOpen(false)
        setConfirming(false)
      }
    }
    function onKeyDown (event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setOpen(false)
        setConfirming(false)
      }
    }

    document.addEventListener('pointerdown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('pointerdown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [open])

  const handleDelete = () => {
    startTransition(async () => {
      const result = await deleteDraft(story.id)
      if (!result.ok) {
        setError(result.error)
        return
      }
      // El revalidatePath('/dashboard') de la action refresca la lista y
      // los counts; la fila desaparece con el re-render del server.
      setError(null)
      setConfirming(false)
      setOpen(false)
    })
  }

  const isArchived = story.archived_at !== null

  // Archive/Unarchive (f46): reversible, sin confirm. El revalidatePath de la
  // action mueve la fila de tab (Published/Drafts ↔ Archived) en el re-render.
  const handleArchiveToggle = () => {
    startTransition(async () => {
      const result = isArchived
        ? await unarchivePost(story.id)
        : await archivePost(story.id)
      if (!result.ok) {
        setError(result.error)
        return
      }
      setError(null)
      setOpen(false)
    })
  }

  return (
    <div ref={containerRef} className='relative flex'>
      <button
        type='button'
        aria-label={t('actionsFor', { title: story.title })}
        aria-haspopup='menu'
        aria-expanded={open}
        onClick={() => {
          setOpen((value) => !value)
          setConfirming(false)
        }}
        className='rounded-full text-text-muted'
      >
        <Ellipsis aria-hidden='true' className='h-[18px] w-[18px]' />
      </button>

      {open && !confirming && (
        <div
          role='menu'
          aria-label={t('actionsFor', { title: story.title })}
          className='absolute right-0 top-[calc(100%+8px)] z-10 min-w-40 rounded-xl border border-border-subtle bg-surface-card p-1.5 shadow-crayon'
        >
          {story.status === 'published'
            ? (
              <TransitionLink role='menuitem' href={`/post/${story.slug}`} className={`block ${MENU_ITEM_CLASSES}`}>
                {t('viewStory')}
              </TransitionLink>
              )
            : (
              <>
                <TransitionLink role='menuitem' href={`/write?draft=${story.id}`} className={`block ${MENU_ITEM_CLASSES}`}>
                  {t('editDraft')}
                </TransitionLink>
                <button
                  type='button'
                  role='menuitem'
                  onClick={() => setConfirming(true)}
                  className={MENU_ITEM_CLASSES}
                >
                  {t('deleteDraft')}
                </button>
              </>
              )}
          <button
            type='button'
            role='menuitem'
            onClick={handleArchiveToggle}
            disabled={pending}
            className={MENU_ITEM_CLASSES}
          >
            {isArchived ? t('unarchive') : t('archive')}
          </button>
          {error !== null && (
            <p role='alert' className='px-3 py-1 font-caption text-xs text-text-secondary'>{error}</p>
          )}
        </div>
      )}

      {open && confirming && (
        <div
          role='alertdialog'
          aria-label={t('deleteConfirmLabel', { title: story.title })}
          aria-describedby={`delete-draft-${story.id}`}
          className='absolute right-0 top-[calc(100%+8px)] z-10 flex w-56 flex-col gap-3 rounded-xl border border-border-subtle bg-surface-card p-4 shadow-crayon'
        >
          <p id={`delete-draft-${story.id}`} className='font-body text-sm text-text-primary'>
            {t('deleteConfirmQuestion')}
          </p>
          {error !== null && (
            <p role='alert' className='font-caption text-xs text-text-secondary'>{error}</p>
          )}
          <div className='flex items-center gap-2'>
            <button
              type='button'
              onClick={handleDelete}
              disabled={pending}
              className='rounded-full bg-accent-primary px-4 py-1.5 font-body text-sm font-semibold text-text-inverse'
            >
              {pending ? t('deleting') : t('delete')}
            </button>
            <button
              type='button'
              onClick={() => {
                // Cancel cierra el popover entero: dejarlo en el menú haría
                // que el siguiente click del trigger lo cerrara (toggle).
                setConfirming(false)
                setOpen(false)
              }}
              disabled={pending}
              className='rounded-full px-4 py-1.5 font-body text-sm text-text-primary hover:bg-surface-primary'
            >
              {t('cancel')}
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
