import type { Metadata } from 'next'
import { Geist, Inter, Playfair_Display as PlayfairDisplay } from 'next/font/google'
import { TransitionRouterProvider } from '@/components/providers/transition-router-provider'
import { SITE_DESCRIPTION, SITE_NAME, SITE_URL } from '@/lib/site'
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
}

export default function RootLayout ({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang='en' className={`${playfairDisplay.variable} ${inter.variable} ${geist.variable}`}>
      <body>
        {/* Skip-link: primer focusable del <body>, oculto hasta :focus (clase
            skip-link en globals.css). Salta al <main id="main"> de cada ruta. */}
        <a href='#main' className='skip-link'>Saltar al contenido</a>
        <TransitionRouterProvider>{children}</TransitionRouterProvider>
      </body>
    </html>
  )
}
