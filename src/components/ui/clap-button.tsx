'use client'

import { HandHeart } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { useState, useTransition } from 'react'
import { clapPost } from '@/lib/actions/engagement'

// Clap del byline del Article Reader. Extensión documentada del diseño (el
// .pen no trae UI de claps, ver progress/explore_post_engagement.md): icono
// hand-heart 20px en el lenguaje de la fila de iconos de b7LwnQ + contador
// total Geist 13 text-muted al lado. text-secondary sin clap propio,
// accent-text cuando el usuario ya aplaudió (token auxiliar accesible: el
// color es el ÚNICO diferenciador del estado, así que debe cumplir 1.4.11
// ≥3:1 — accent-primary solo daba 2.20:1 sobre surface-primary). Cada click suma 1 (tope 50
// por usuario, el del CHECK de la DB); anónimo → la action redirige a
// /signin. El estado visible se actualiza con los totales REALES que
// devuelve la action (DB), no con aritmética local.

export interface ClapButtonProps {
  postId: string
  totalClaps: number
  userClaps: number
}

export function ClapButton ({ postId, totalClaps, userClaps }: ClapButtonProps) {
  const t = useTranslations('reader')
  const [totals, setTotals] = useState({ totalClaps, userClaps })
  const [error, setError] = useState<string | null>(null)
  const [pending, startTransition] = useTransition()

  const handleClap = () => {
    startTransition(async () => {
      const result = await clapPost(postId)
      if (!result.ok) {
        setError(result.error)
        return
      }
      setError(null)
      setTotals({ totalClaps: result.totalClaps, userClaps: result.userClaps })
    })
  }

  const clapped = totals.userClaps > 0
  return (
    <span className='flex items-center gap-1.5'>
      {/* disabled mientras la action está en vuelo: cada click cuenta uno
          (sin tragarse el siguiente) y no hay dobles envíos */}
      <button
        type='button'
        onClick={handleClap}
        disabled={pending}
        aria-pressed={clapped}
        aria-label={t('clapAria', { total: totals.totalClaps, yours: totals.userClaps })}
        className={clapped ? 'text-accent-text' : 'text-text-secondary'}
      >
        <HandHeart aria-hidden='true' className='h-5 w-5' />
      </button>
      {/* aria-hidden: el conteo ya va en el label del botón */}
      <span aria-hidden='true' className='font-caption text-[13px] text-text-muted'>
        {totals.totalClaps}
      </span>
      {error !== null && <span role='alert' className='sr-only'>{error}</span>}
    </span>
  )
}
