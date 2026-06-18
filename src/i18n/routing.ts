import { defineRouting } from 'next-intl/routing'

// Fuente única de verdad del routing i18n (feature 56). Decisiones del usuario:
// español por defecto, inglés disponible con selector, prefijo de locale SIEMPRE
// visible (también el default). `routing.locales` es un readonly tuple
// ('es'|'en')[]; se reutiliza en generateStaticParams y hasLocale.
export const routing = defineRouting({
  locales: ['es', 'en'],
  defaultLocale: 'es',
  // /es y /en visibles SIEMPRE: '/' redirige a '/es' de forma determinista.
  localePrefix: 'always',
  // Sin auto-redirect por accept-language/cookie: el default es /es explícito y
  // el cambio de idioma es siempre vía el selector (router.replace({locale})).
  localeDetection: false,
})

// Locale soportado ('es' | 'en'). Lo consumen las utils locale-aware (fechas)
// y los call-sites que pasan el locale resuelto (useLocale()/getLocale()).
export type Locale = typeof routing.locales[number]
