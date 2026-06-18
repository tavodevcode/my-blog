'use client'

import { Share } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { useEffect, useRef, useState } from 'react'

// Share del byline del Article Reader (b7LwnQ) y de la M Article Bar mobile
// (k2AKJQ). Misma afordancia visual que clap/bookmark: icono lucide Share 20px
// text-secondary. Sin backend: usa la Web Share API nativa cuando existe
// (móviles, Safari) y, donde no, copia el enlace canónico al portapapeles con
// una confirmación accesible transitoria (role=status, sin sistema de toast en
// el repo). La URL absoluta se construye en cliente con window.location.origin
// (no existe en SSR), no en el server component: este solo pasa slug y title.

export interface ShareButtonProps {
  /** Slug del post: con él se arma la URL canónica /post/<slug> en cliente. */
  slug: string
  /** Título del post: texto a compartir (Web Share / intent / mailto). */
  title: string
  /** Nombre accesible honesto del trigger. Por defecto, "Compartir esta historia". */
  label?: string
}

// Tiempo que la confirmación "Link copied" permanece visible antes de ocultarse.
const CONFIRMATION_MS = 2000

export function ShareButton ({ slug, title, label }: ShareButtonProps) {
  const t = useTranslations('reader')
  const accessibleLabel = label ?? t('share')
  const [copied, setCopied] = useState(false)
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => () => {
    if (timeoutRef.current !== null) clearTimeout(timeoutRef.current)
  }, [])

  const showCopied = () => {
    setCopied(true)
    if (timeoutRef.current !== null) clearTimeout(timeoutRef.current)
    timeoutRef.current = setTimeout(() => setCopied(false), CONFIRMATION_MS)
  }

  const handleShare = async () => {
    const url = `${window.location.origin}/post/${slug}`

    if (typeof navigator.share === 'function') {
      try {
        await navigator.share({ title, url })
        return
      } catch (error) {
        // El usuario canceló la hoja de compartir: silencio, no es un fallo.
        if (error instanceof DOMException && error.name === 'AbortError') return
        // Cualquier otro fallo de la API nativa → cae al fallback de copiar.
      }
    }

    try {
      await navigator.clipboard.writeText(url)
      showCopied()
    } catch {
      // Sin Web Share ni clipboard disponibles no hay acción posible; el
      // trigger conserva su nombre accesible y no rompe la página.
    }
  }

  return (
    <span className='relative inline-flex'>
      <button
        type='button'
        onClick={handleShare}
        aria-label={accessibleLabel}
        className='text-text-secondary'
      >
        <Share aria-hidden='true' className='h-5 w-5' />
      </button>
      {/* Confirmación inline accesible (no hay toast en el repo): visible y
          anunciada (role=status aria-live polite), con tokens, auto-oculta.
          Posicionada bajo el icono sin empujar la fila (absolute). */}
      <span
        role='status'
        aria-live='polite'
        className={`pointer-events-none absolute right-0 top-[calc(100%+8px)] z-10 whitespace-nowrap rounded-lg border border-border-subtle bg-surface-card px-2.5 py-1 font-body text-xs text-text-primary shadow-crayon transition-opacity ${copied ? 'opacity-100' : 'opacity-0'}`}
      >
        {copied ? t('linkCopied') : ''}
      </span>
    </span>
  )
}
