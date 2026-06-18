'use client'

import { useTranslations } from 'next-intl'
import { useState, useTransition } from 'react'

import { Button } from '@/components/ui/button'
import { followAuthorAction, unfollowAuthorAction } from '@/lib/actions/follow'

// Botón Follow real del header del perfil (feature 48), sobre el botón del frame
// n48PY. Estado Follow/Following persistido en la tabla follows; anónimo → la
// action redirige a /signin (criterio de acceptance, patrón clap/bookmark f11).
//
// Fidelidad: el frame n48PY muestra el estado por defecto como Button PRIMARY
// (accent-primary, crayon, radius-full). El estado "Following" (no presente en
// el frame estático) usa Button SECONDARY (surface-card) — extensión coherente
// con el design system: el mismo lenguaje que el botón Message del frame, y el
// patrón habitual (un estado "ya hecho" se vuelve discreto). Decisión en
// progress/impl_follow_system.md. Toggle con useTransition (patrón BookmarkButton).

export interface FollowButtonProps {
  authorId: string
  authorUsername: string
  authorName: string
  /** Estado inicial resuelto en server (isFollowing). */
  initialFollowing: boolean
}

export function FollowButton ({
  authorId,
  authorUsername,
  authorName,
  initialFollowing,
}: FollowButtonProps) {
  const t = useTranslations('reader')
  const [following, setFollowing] = useState(initialFollowing)
  const [error, setError] = useState<string | null>(null)
  const [pending, startTransition] = useTransition()

  const handleToggle = () => {
    startTransition(async () => {
      const action = following ? unfollowAuthorAction : followAuthorAction
      const result = await action(authorId, authorUsername)
      if (!result.ok) {
        setError(result.error)
        return
      }
      setError(null)
      setFollowing(result.following)
    })
  }

  return (
    <span className='relative inline-flex flex-col items-center'>
      {/* aria-pressed comunica el estado follow/following al lector de pantalla;
          disabled en vuelo evita dobles envíos (el siguiente click espera al
          estado persistido). El label nombra al autor para no ser un "Follow"
          ambiguo fuera de contexto. */}
      <Button
        type='button'
        variant={following ? 'secondary' : 'primary'}
        onClick={handleToggle}
        disabled={pending}
        aria-pressed={following}
        aria-label={following
          ? t('followingAuthor', { name: authorName })
          : t('followAuthor', { name: authorName })}
      >
        {following ? t('following') : t('follow')}
      </Button>
      {error !== null && <span role='alert' className='sr-only'>{error}</span>}
    </span>
  )
}
