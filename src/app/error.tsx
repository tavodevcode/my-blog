'use client'

import { CircleAlert } from 'lucide-react'
import { useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { EmptyState } from '@/components/ui/empty-state'

// Error boundary raíz: errores inesperados de cualquier ruta. No hay frame
// dedicado en el .pen (System States R13FeO solo define toasts), así que se
// compone con el lenguaje del frame: card de estado (EmptyState) con icono
// de alerta y acciones crayon Try again (reset del boundary) + Back home.
// Sin TopNav: el boundary es client y no puede leer la sesión server-side —
// antes una nav mentirosa (siempre anónima) que ninguna.

export default function RootError ({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  useEffect(() => {
    // Observabilidad mínima del boundary (patrón oficial de Next.js): el
    // error real nunca se enseña al lector, pero tampoco se traga.
    console.error(error)
  }, [error])

  return (
    <main id='main' tabIndex={-1} className='flex min-h-dvh items-center justify-center px-16 py-20'>
      <div className='w-[580px] max-w-full'>
        <EmptyState
          icon={CircleAlert}
          headingLevel='h1'
          title='Something went sideways'
          description='An unexpected error interrupted the story. Nothing was lost — try again, or head back to the stories.'
        >
          <div className='flex items-center justify-center gap-3.5'>
            <Button onClick={reset}>Try again</Button>
            <Button variant='secondary' href='/'>Back home</Button>
          </div>
        </EmptyState>
      </div>
    </main>
  )
}
