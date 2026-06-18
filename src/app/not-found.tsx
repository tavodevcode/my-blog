import { NextIntlClientProvider } from 'next-intl'
import { Geist, Inter, Playfair_Display as PlayfairDisplay } from 'next/font/google'
import { cookies } from 'next/headers'
import type { Metadata } from 'next'
import { Footer } from '@/components/layout/footer'
import { MobileNav } from '@/components/layout/mobile-nav'
import { TopNav } from '@/components/layout/top-nav'
import { NotFoundContent } from '@/components/ui/not-found-content'
import { routing } from '@/i18n/routing'
import { getSessionProfile } from '@/lib/queries/get-session-profile'
import { createClient } from '@/lib/supabase/server'
import { normalizeTheme, THEME_COOKIE } from '@/lib/theme/theme'
import esMessages from '../../messages/es.json'
import './globals.css'

// 404 raíz (feature 56): red de seguridad para URLs que NO entran al segmento
// [locale] (no deberían tras el proxy, pero es el último recurso). Como el root
// layout (src/app/layout.tsx) es un passthrough sin <html>/<body> (esos viven en
// [locale]/layout.tsx), este boundary DEBE aportar él mismo el <html>/<body> y las
// fuentes — si no, Next lanza "Missing <html> and <body> tags in the root layout".
// Vive fuera de [locale], así que tampoco hay NextIntlClientProvider del layout: lo
// provee él mismo con el locale por defecto (es) y los mensajes es, para que el
// chrome client (TopNav/MobileNav con useTranslations) y NotFoundContent rendericen.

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
  title: esMessages.states.notFound.metaTitle,
}

export default async function NotFound () {
  const supabase = await createClient()
  const profile = await getSessionProfile(supabase)
  const user = profile === null
    ? null
    : { name: profile.name, avatarUrl: profile.avatar_url }

  const cookieStore = await cookies()
  const theme = normalizeTheme(cookieStore.get(THEME_COOKIE)?.value)

  return (
    <html
      lang={routing.defaultLocale}
      data-theme={theme ?? undefined}
      className={`${playfairDisplay.variable} ${inter.variable} ${geist.variable}`}
    >
      <body>
        <a href='#main' className='skip-link'>{esMessages.a11y.skipToContent}</a>
        <NextIntlClientProvider locale={routing.defaultLocale} messages={esMessages}>
          <div className='flex min-h-dvh flex-col'>
            <div className='max-md:hidden'>
              <TopNav user={user} />
            </div>
            <MobileNav user={user} />

            <NotFoundContent />

            <div className='max-md:hidden'>
              <Footer />
            </div>
          </div>
        </NextIntlClientProvider>
      </body>
    </html>
  )
}
