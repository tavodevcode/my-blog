'use client'

import { Ellipsis } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { useEffect, useRef, useState } from 'react'

// Menú "..." del byline del Article Reader (b7LwnQ) y de la M Article Bar
// mobile (k2AKJQ). El trigger es el icono lucide Ellipsis 20px text-secondary,
// idéntico al resto de la fila. El popover es una extensión FUERA del diseño
// (como el UserMenu de la f37: el .pen no trae menú): reusa su patrón accesible
// —useRef + cierre por pointerdown fuera + Escape + role=menu/menuitem +
// aria-haspopup/aria-expanded— y su estilo (surface-card, border-subtle, radius,
// shadow-crayon) con tokens, en light y dark. Sin backend: Copy link copia el
// enlace canónico al portapapeles, Share on X abre la intent en pestaña nueva y
// Share via email abre un mailto. La URL absoluta se resuelve en cliente
// (window.location.origin no existe en SSR): se calcula en un efecto para que
// los href de los <a> queden bien tras montar, no en el render SSR.

export interface ArticleMoreMenuProps {
  /** Slug del post: con él se arma la URL canónica /post/<slug> en cliente. */
  slug: string
  /** Título del post: texto compartido (intent de X y subject del mailto). */
  title: string
}

// Tiempo que la confirmación "Link copied" permanece visible antes de ocultarse.
const CONFIRMATION_MS = 2000

export function ArticleMoreMenu ({ slug, title }: ArticleMoreMenuProps) {
  const t = useTranslations('reader')
  const [open, setOpen] = useState(false)
  const [copied, setCopied] = useState(false)
  // SSR-safe: el primer render coincide con el server con el path relativo
  // (href válido). El origin solo existe en cliente, así que la URL absoluta se
  // resuelve tras montar leyendo window.location y sincronizándola con React —
  // el caso legítimo de "leer del sistema externo al montar" del docs de
  // useEffect; el lint heurístico de set-state-in-effect no lo distingue.
  const [url, setUrl] = useState(`/post/${slug}`)
  const containerRef = useRef<HTMLDivElement>(null)
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- sync inicial del origin (solo-cliente)
    setUrl(`${window.location.origin}/post/${slug}`)
  }, [slug])

  useEffect(() => () => {
    if (timeoutRef.current !== null) clearTimeout(timeoutRef.current)
  }, [])

  useEffect(() => {
    if (!open) return

    function onPointerDown (event: PointerEvent) {
      const container = containerRef.current
      if (container !== null && event.target instanceof Node && !container.contains(event.target)) {
        setOpen(false)
      }
    }
    function onKeyDown (event: KeyboardEvent) {
      if (event.key === 'Escape') setOpen(false)
    }

    document.addEventListener('pointerdown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('pointerdown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [open])

  const handleCopyLink = async () => {
    setOpen(false)
    try {
      await navigator.clipboard.writeText(url)
      setCopied(true)
      if (timeoutRef.current !== null) clearTimeout(timeoutRef.current)
      timeoutRef.current = setTimeout(() => setCopied(false), CONFIRMATION_MS)
    } catch {
      // Sin clipboard disponible no hay acción posible; el menú se cierra igual.
    }
  }

  const tweetHref = `https://twitter.com/intent/tweet?text=${encodeURIComponent(title)}&url=${encodeURIComponent(url)}`
  const mailtoHref = `mailto:?subject=${encodeURIComponent(title)}&body=${encodeURIComponent(url)}`

  const itemClass = 'block w-full rounded-lg px-3 py-2 text-left font-body text-sm text-text-primary hover:bg-surface-primary'

  return (
    <div ref={containerRef} className='relative inline-flex'>
      <button
        type='button'
        aria-label={t('moreOptions')}
        aria-haspopup='menu'
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
        className='text-text-secondary'
      >
        <Ellipsis aria-hidden='true' className='h-5 w-5' />
      </button>
      {open && (
        <div
          role='menu'
          aria-label={t('moreOptions')}
          className='absolute right-0 top-[calc(100%+8px)] z-10 min-w-44 rounded-xl border border-border-subtle bg-surface-card p-1.5 shadow-crayon'
        >
          <button
            type='button'
            role='menuitem'
            onClick={handleCopyLink}
            className={itemClass}
          >
            {t('copyLink')}
          </button>
          <a
            role='menuitem'
            href={tweetHref}
            target='_blank'
            rel='noopener noreferrer'
            onClick={() => setOpen(false)}
            className={itemClass}
          >
            {t('shareOnX')}
          </a>
          <a
            role='menuitem'
            href={mailtoHref}
            onClick={() => setOpen(false)}
            className={itemClass}
          >
            {t('shareViaEmail')}
          </a>
        </div>
      )}
      {/* Misma confirmación accesible que el ShareButton: visible, anunciada
          (role=status aria-live polite), con tokens, auto-oculta. */}
      <span
        role='status'
        aria-live='polite'
        className={`pointer-events-none absolute right-0 top-[calc(100%+8px)] z-20 whitespace-nowrap rounded-lg border border-border-subtle bg-surface-card px-2.5 py-1 font-body text-xs text-text-primary shadow-crayon transition-opacity ${copied ? 'opacity-100' : 'opacity-0'}`}
      >
        {copied ? t('linkCopied') : ''}
      </span>
    </div>
  )
}
