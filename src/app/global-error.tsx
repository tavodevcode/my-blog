'use client'

import { CircleAlert } from 'lucide-react'
import { NextIntlClientProvider, useTranslations } from 'next-intl'
import { Geist, Inter, Playfair_Display as PlayfairDisplay } from 'next/font/google'
import { useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { EmptyState } from '@/components/ui/empty-state'
import { routing } from '@/i18n/routing'
import enMessages from '../../messages/en.json'
import esMessages from '../../messages/es.json'
import './globals.css'

// Global error boundary (feature 56): captura errores del root layout o no
// capturados por boundaries inferiores. Como el root layout (src/app/layout.tsx)
// es un passthrough sin <html>/<body> (viven en [locale]/layout.tsx), un error a
// nivel root no tendría <html> — `global-error.tsx` es el patrón de Next para ese
// caso: reemplaza TODO el documento y DEBE aportar su propio <html>/<body>.
// Provee su propio NextIntlClientProvider (el provider del layout pudo no montar):
// el locale se deriva del pathname (/en/… → en, resto → defaultLocale es) sin
// depender del árbol caído. Errores DENTRO de /[locale] los captura antes el
// [locale]/error.tsx (con chrome y provider del layout). El copy se traduce en f57.

const playfairDisplay = PlayfairDisplay({ subsets: ['latin'], variable: '--font-playfair-display' })
const inter = Inter({ subsets: ['latin'], variable: '--font-inter' })
const geist = Geist({ subsets: ['latin'], variable: '--font-geist' })

const MESSAGES = { es: esMessages, en: enMessages } as const

function localeFromPath (): typeof routing.locales[number] {
  if (typeof window === 'undefined') return routing.defaultLocale
  const seg = window.location.pathname.split('/')[1]
  return routing.locales.includes(seg as typeof routing.locales[number])
    ? (seg as typeof routing.locales[number])
    : routing.defaultLocale
}

// El contenido del error vive en su PROPIO componente para poder llamar
// useTranslations: el provider se monta dentro de GlobalError, así que un hook
// de traducción solo es válido por debajo de él (no en el componente que lo monta).
function GlobalErrorContent ({ reset }: { reset: () => void }) {
  const t = useTranslations('states.error')
  return (
    <main id='main' tabIndex={-1} className='flex min-h-dvh items-center justify-center px-16 py-20'>
      <div className='w-[580px] max-w-full'>
        <EmptyState
          icon={CircleAlert}
          headingLevel='h1'
          title={t('title')}
          description={t('description')}
        >
          <div className='flex items-center justify-center gap-3.5'>
            <Button onClick={reset}>{t('tryAgain')}</Button>
            <Button variant='secondary' href='/'>{t('backHome')}</Button>
          </div>
        </EmptyState>
      </div>
    </main>
  )
}

export default function GlobalError ({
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

  const locale = localeFromPath()

  return (
    <html lang={locale} className={`${playfairDisplay.variable} ${inter.variable} ${geist.variable}`}>
      <body>
        <NextIntlClientProvider locale={locale} messages={MESSAGES[locale]}>
          <GlobalErrorContent reset={reset} />
        </NextIntlClientProvider>
      </body>
    </html>
  )
}
