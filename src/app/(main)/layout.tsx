import { Footer } from '@/components/layout/footer'
import { TopNav } from '@/components/layout/top-nav'

// Chrome común de todas las pantallas salvo las de auth (grupo (auth)):
// Top Nav arriba + Footer abajo, sobre el fondo texturizado global del
// root layout (f1). La sesión real llega en la feature 8; mientras tanto
// el nav renderiza el estado sin usuario (Sign in / Get started).
export default function MainLayout ({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <div className='flex min-h-dvh flex-col'>
      <TopNav />
      <div className='flex-1'>{children}</div>
      <Footer />
    </div>
  )
}
