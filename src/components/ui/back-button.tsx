'use client'

import { ArrowLeft } from 'lucide-react'
import { useRouter } from 'next/navigation'

// Back de la M Article Bar (frame Mobile/Article k2AKJQ): flecha 22 que
// vuelve a la pantalla anterior con el history real del navegador (en mobile
// se llega al artículo desde feed/topic/perfil y el diseño no fija destino).

export interface BackButtonProps {
  label?: string
  className?: string
}

export function BackButton ({ label = 'Go back', className = '' }: BackButtonProps) {
  const router = useRouter()
  return (
    <button
      type='button'
      aria-label={label}
      onClick={() => router.back()}
      className={`flex text-text-primary ${className}`.trim()}
    >
      <ArrowLeft aria-hidden='true' className='h-[22px] w-[22px]' />
    </button>
  )
}
