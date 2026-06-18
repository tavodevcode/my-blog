'use client'

import { Bookmark } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { useState, useTransition } from 'react'
import { toggleBookmark } from '@/lib/actions/engagement'

// Bookmark real (f11) sobre el icono del diseño: 20px en el byline de
// b7LwnQ, 18px discreto en la fila Meta de la Post Card (extensión mínima,
// W4saxa no trae engagement). text-secondary sin guardar; accent-primary +
// fill guardado. Toggle persistido en la tabla bookmarks; anónimo → la
// action redirige a /signin. `relative` para quedar por encima del
// stretched link de la card (after:inset-0).

export interface BookmarkButtonProps {
  postId: string
  bookmarked: boolean
  /** byline 20px (b7LwnQ) | card 18px en la fila Meta */
  size?: 'byline' | 'card'
  /** Nombre accesible; en listados contextualiza: "Guardar <título>". */
  label?: string
  className?: string
}

export function BookmarkButton ({
  postId,
  bookmarked,
  size = 'byline',
  label,
  className = '',
}: BookmarkButtonProps) {
  const t = useTranslations('reader')
  const accessibleLabel = label ?? t('bookmarkStory')
  const [saved, setSaved] = useState(bookmarked)
  const [error, setError] = useState<string | null>(null)
  const [pending, startTransition] = useTransition()

  const handleToggle = () => {
    startTransition(async () => {
      const result = await toggleBookmark(postId)
      if (!result.ok) {
        setError(result.error)
        return
      }
      setError(null)
      setSaved(result.bookmarked)
    })
  }

  const iconSize = size === 'byline' ? 'h-5 w-5' : 'h-[18px] w-[18px]'
  return (
    <span className={`relative inline-flex ${className}`.trim()}>
      {/* disabled en vuelo: el toggle siguiente espera al estado persistido */}
      <button
        type='button'
        onClick={handleToggle}
        disabled={pending}
        aria-pressed={saved}
        aria-label={accessibleLabel}
        className={saved ? 'text-accent-primary' : 'text-text-secondary'}
      >
        <Bookmark
          aria-hidden='true'
          className={`${iconSize} ${saved ? 'fill-current' : ''}`.trim()}
        />
      </button>
      {error !== null && <span role='alert' className='sr-only'>{error}</span>}
    </span>
  )
}
