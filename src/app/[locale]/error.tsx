'use client'

import { CircleAlert } from 'lucide-react'
import { useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { EmptyState } from '@/components/ui/empty-state'

// Error boundary del árbol localizado (feature 56): captura errores inesperados de
// las páginas bajo /[locale]. Se renderiza DENTRO del [locale]/layout, que ya monta
// <html>/<body> y el NextIntlClientProvider, así que aquí no hace falta proveerlos
// (a diferencia del global-error raíz). Sin TopNav: el boundary es client y no puede
// leer la sesión server-side. No hay frame dedicado en el .pen (System States
// R13FeO solo define toasts); se compone con el lenguaje del frame. El copy se
// traduce en la f57; aquí queda en el idioma del frame.

export default function LocaleError ({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  useEffect(() => {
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
