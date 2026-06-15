import type { Metadata } from 'next'
import { NotFoundContent } from '@/components/ui/not-found-content'

// 404 del grupo (main): captura los notFound() lanzados dentro del grupo
// (perfil de autor o topic inexistente, etc.). NO monta chrome ni lee sesión:
// el (main)/layout ya aporta TopNav/MobileNav/Footer/TabBar alrededor de este
// boundary, así que aquí solo va el contenido compartido <NotFoundContent />
// — sin esto, el chrome se duplicaba contra el del root not-found (feature 32).
//
// El wrapper flex-col resuelve el flex-1 del <main> de NotFoundContent dentro
// del <div className='flex-1'> con el que el layout envuelve a children, para
// que el cuerpo ocupe el alto disponible (centrado vertical en mobile, Q2IWC).

export const metadata: Metadata = {
  title: 'Page not found — gusblog',
}

export default function NotFound () {
  return (
    <div className='flex flex-1 flex-col'>
      <NotFoundContent />
    </div>
  )
}
