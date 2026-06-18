import { hasLocale, NextIntlClientProvider } from 'next-intl'
import { getTranslations, setRequestLocale } from 'next-intl/server'
import { Geist, Inter, Playfair_Display as PlayfairDisplay } from 'next/font/google'
import { cookies } from 'next/headers'
import { notFound } from 'next/navigation'
import type { Metadata } from 'next'
import { TransitionRouterProvider } from '@/components/providers/transition-router-provider'
import { routing } from '@/i18n/routing'
import { SITE_URL } from '@/lib/site'
import { normalizeTheme, THEME_COOKIE } from '@/lib/theme/theme'
import '../globals.css'

const playfairDisplay = PlayfairDisplay({
  subsets: ['latin'],
  variable: '--font-playfair-display',
})

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
})

const geist = Geist({
  subsets: ['latin'],
  variable: '--font-geist',
})

// Prerenderiza el árbol [locale] por cada locale soportado (feature 56). Sin
// esto, usar getTranslations/useTranslations fuerza dynamic con localePrefix:always.
export function generateStaticParams () {
  return routing.locales.map((locale) => ({ locale }))
}

export async function generateMetadata (
  { params }: { params: Promise<{ locale: string }> }
): Promise<Metadata> {
  const { locale } = await params
  const t = await getTranslations({ locale, namespace: 'metadata.global' })
  return {
    metadataBase: new URL(SITE_URL),
    title: {
      default: t('siteName'),
      template: `%s — ${t('siteName')}`,
    },
    description: t('siteDescription'),
    // Discoverability del feed RSS: Next emite el <link rel=alternate> en el
    // <head>. Feed por locale (f57): apunta a /{locale}/feed.xml para que cada
    // documento ofrezca el feed en su idioma (el /feed.xml raíz redirige a /es).
    alternates: {
      types: {
        'application/rss+xml': `/${locale}/feed.xml`,
      },
    },
  }
}

export default async function LocaleLayout ({
  children,
  params,
}: Readonly<{
  children: React.ReactNode
  params: Promise<{ locale: string }>
}>) {
  const { locale } = await params
  // El segmento [locale] actúa como catch-all: un locale inválido (p. ej.
  // /xx/...) debe dar 404 en vez de renderizar con el default silenciosamente.
  if (!hasLocale(routing.locales, locale)) notFound()

  // Habilita rendering estático de este árbol (imprescindible con
  // localePrefix:'always'). Antes de cualquier getTranslations.
  setRequestLocale(locale)

  // SSR sin flash (feature 30): si el usuario forzó tema (cookie), se pinta
  // data-theme en <html> para que el server emita ya el tema correcto. Sin
  // cookie no se pinta el atributo y manda el @media prefers-color-scheme.
  const cookieStore = await cookies()
  const theme = normalizeTheme(cookieStore.get(THEME_COOKIE)?.value)
  const t = await getTranslations({ locale, namespace: 'a11y' })

  return (
    <html
      lang={locale}
      data-theme={theme ?? undefined}
      className={`${playfairDisplay.variable} ${inter.variable} ${geist.variable}`}
    >
      <body>
        {/* Skip-link: primer focusable del <body>, oculto hasta :focus (clase
            skip-link en globals.css). Salta al <main id="main"> de cada ruta. */}
        <a href='#main' className='skip-link'>{t('skipToContent')}</a>
        <NextIntlClientProvider>
          <TransitionRouterProvider>{children}</TransitionRouterProvider>
        </NextIntlClientProvider>
      </body>
    </html>
  )
}
