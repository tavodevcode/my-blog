import type { Metadata } from 'next'
import { Footer } from '@/components/layout/footer'
import { MobileNav } from '@/components/layout/mobile-nav'
import { TopNav } from '@/components/layout/top-nav'
import { NotFoundContent } from '@/components/ui/not-found-content'
import { getSessionProfile } from '@/lib/queries/get-session-profile'
import { createClient } from '@/lib/supabase/server'

// 404 raíz: captura las URLs sin match, que solo tienen el root layout (sin
// chrome). Por eso este boundary monta él mismo el chrome del grupo (main)
// (TopNav + MobileNav + Footer), leyendo la sesión server-side como el layout
// (f3). En mobile (frame Q2IWC, f22) monta MobileNav SIN TabBar.
//
// El contenido del 404 vive en <NotFoundContent /> (componente puro, sin
// chrome) y se comparte con src/app/(main)/not-found.tsx, que NO monta chrome
// porque el (main)/layout ya aporta TopNav/MobileNav/Footer/TabBar — así un
// notFound() dentro de (main) ya no duplica nav/footer (feature 32).

export const metadata: Metadata = {
  title: 'Page not found — gusblog',
}

export default async function NotFound () {
  const supabase = await createClient()
  const profile = await getSessionProfile(supabase)
  const user = profile === null
    ? null
    : { name: profile.name, avatarUrl: profile.avatar_url }

  return (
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
  )
}
