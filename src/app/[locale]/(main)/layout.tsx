import { Footer } from '@/components/layout/footer'
import { MobileNav } from '@/components/layout/mobile-nav'
import { TabBar } from '@/components/layout/tab-bar'
import { TopNav } from '@/components/layout/top-nav'
import { getSessionProfile } from '@/lib/queries/get-session-profile'
import { createClient } from '@/lib/supabase/server'

// Chrome común de todas las pantallas salvo las de auth (grupo (auth)):
// Top Nav arriba + Footer abajo, sobre el fondo texturizado global del root
// layout (f1). Desde la f8 el layout lee la sesión server-side y el nav
// muestra Write + avatar (con menú Sign out) cuando hay usuario.
// Desde la f21, <768px el chrome es el de los frames Mobile/*: MobileNav
// (PvN67) arriba y TabBar fija (ggg9M) abajo; el TopNav y el Footer son solo
// desktop (los frames mobile no llevan footer — la navegación inferior la
// cubre el TabBar). El pb-20 mobile reserva la altura de la barra fija.
export default async function MainLayout ({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  const supabase = await createClient()
  const profile = await getSessionProfile(supabase)
  const user = profile === null
    ? null
    : { name: profile.name, avatarUrl: profile.avatar_url }

  return (
    <div className='flex min-h-dvh flex-col max-md:pb-20'>
      <div className='max-md:hidden'>
        <TopNav user={user} />
      </div>
      <MobileNav user={user} />
      <div className='flex-1'>{children}</div>
      <div className='max-md:hidden'>
        <Footer />
      </div>
      <TabBar />
    </div>
  )
}
