import type { Metadata } from 'next'
import { Geist, Inter, Playfair_Display as PlayfairDisplay } from 'next/font/google'
import { cookies } from 'next/headers'
import { TransitionRouterProvider } from '@/components/providers/transition-router-provider'
import { SITE_DESCRIPTION, SITE_NAME, SITE_URL } from '@/lib/site'
import { normalizeTheme, THEME_COOKIE } from '@/lib/theme/theme'
import './globals.css'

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

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: SITE_NAME,
    template: `%s — ${SITE_NAME}`,
  },
  description: SITE_DESCRIPTION,
  // Discoverability del feed RSS (feature 55): Next emite
  // <link rel="alternate" type="application/rss+xml" href="/feed.xml"> en el
  // <head> de todas las rutas, para que lectores y navegadores lo detecten.
  alternates: {
    types: {
      'application/rss+xml': '/feed.xml',
    },
  },
}

export default async function RootLayout ({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  // SSR sin flash (feature 30): si el usuario forzó tema (cookie), se pinta
  // data-theme en <html> para que el server emita ya el tema correcto. Sin
  // cookie no se pinta el atributo y manda el @media prefers-color-scheme.
  const cookieStore = await cookies()
  const theme = normalizeTheme(cookieStore.get(THEME_COOKIE)?.value)

  return (
    <html
      lang='en'
      data-theme={theme ?? undefined}
      className={`${playfairDisplay.variable} ${inter.variable} ${geist.variable}`}
    >
      <body>
        {/* Skip-link: primer focusable del <body>, oculto hasta :focus (clase
            skip-link en globals.css). Salta al <main id="main"> de cada ruta. */}
        <a href='#main' className='skip-link'>Saltar al contenido</a>
        <TransitionRouterProvider>{children}</TransitionRouterProvider>
      </body>
    </html>
  )
}
