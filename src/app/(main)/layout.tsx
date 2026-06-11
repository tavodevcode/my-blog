import { Footer } from '@/components/layout/footer'
import { TopNav } from '@/components/layout/top-nav'
import { getSessionProfile } from '@/lib/queries/get-session-profile'
import { createClient } from '@/lib/supabase/server'

// Chrome común de todas las pantallas salvo las de auth (grupo (auth)):
// Top Nav arriba + Footer abajo, sobre el fondo texturizado global del root
// layout (f1). Desde la f8 el layout lee la sesión server-side y el nav
// muestra Write + avatar (con menú Sign out) cuando hay usuario.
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
    <div className='flex min-h-dvh flex-col'>
      <TopNav user={user} />
      <div className='flex-1'>{children}</div>
      <Footer />
    </div>
  )
}
