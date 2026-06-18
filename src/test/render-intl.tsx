import { render, type RenderOptions } from '@testing-library/react'
import { NextIntlClientProvider } from 'next-intl'
import type { ReactElement, ReactNode } from 'react'
import esMessages from '../../messages/es.json'
import enMessages from '../../messages/en.json'

// Helper de render para tests RTL de componentes que consumen i18n (feature 56):
// envuelve el árbol con NextIntlClientProvider + los mensajes del locale. Sin él,
// cualquier componente con useTranslations/useLocale/useFormatter lanza. Por
// defecto usa `es` (locale por defecto del sitio). Mantiene la API de RTL render.
//
// Para tests que también dependen del TransitionRouterProvider (navegación VT),
// componer ambos: el provider de VT tolera el contexto null, pero next-intl no —
// siempre hay que envolver con NextIntlClientProvider.

const MESSAGES = { es: esMessages, en: enMessages } as const

export type RenderIntlLocale = keyof typeof MESSAGES

export interface RenderWithIntlOptions extends Omit<RenderOptions, 'wrapper'> {
  locale?: RenderIntlLocale
}

export function renderWithIntl (
  ui: ReactElement,
  { locale = 'es', ...options }: RenderWithIntlOptions = {}
) {
  function Wrapper ({ children }: { children: ReactNode }) {
    return (
      <NextIntlClientProvider locale={locale} messages={MESSAGES[locale]}>
        {children}
      </NextIntlClientProvider>
    )
  }

  return render(ui, { wrapper: Wrapper, ...options })
}
