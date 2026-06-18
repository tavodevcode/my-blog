import { hasLocale } from 'next-intl'
import { getRequestConfig } from 'next-intl/server'

import { routing } from './routing'

// Configuración por request para los Server/Client Components (feature 56).
// `requestLocale` viene del segmento [locale] (lo provee setRequestLocale o el
// proxy). El import() dinámico carga el bundle de mensajes del locale activo;
// los .json viven en la raíz del repo (messages/), de ahí el '../../'.
export default getRequestConfig(async ({ requestLocale }) => {
  const requested = await requestLocale
  const locale = hasLocale(routing.locales, requested)
    ? requested
    : routing.defaultLocale

  return {
    locale,
    messages: (await import(`../../messages/${locale}.json`)).default,
  }
})
