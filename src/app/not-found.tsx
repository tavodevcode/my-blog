import { Sparkle } from 'lucide-react'
import Image from 'next/image'
import type { Metadata } from 'next'
import { Footer } from '@/components/layout/footer'
import { TopNav } from '@/components/layout/top-nav'
import { Button } from '@/components/ui/button'
import { getSessionProfile } from '@/lib/queries/get-session-profile'
import { createClient } from '@/lib/supabase/server'

// 404 fiel al frame iDUxR (referencia exportada en
// progress/design-refs/iDUxR.jpeg): ilustración del erizo con mapa
// (390×330, rotación -1.5°, combo crayon), kicker ERROR 404 en
// accent-primary, título Playfair 48 "This page wandered off", texto Inter
// 15 w440 y CTAs Back home (primary → /) + Search stories (secondary →
// /search). El boundary vive en la raíz (cubre URLs sin match y los
// notFound() de slug/username), así que monta él mismo el chrome TopNav +
// Footer del grupo (main), leyendo la sesión server-side como el layout (f3).

export const metadata: Metadata = {
  title: 'Page not found — gusblog',
}

// Sparkles decorativos del frame (en viewport 1440: ~(305,268), (1124,310)
// rot15, (348,724) rot30 y (1088,690) rot-20), reanclados al <main> para
// que sobrevivan a cualquier alto de contenido.
const SPARKLE_MARKS = [
  'left-[305px] top-[160px] h-4 w-4',
  'right-[300px] top-[200px] h-[18px] w-[18px] rotate-[15deg]',
  'left-[348px] bottom-[120px] h-[13px] w-[13px] rotate-[30deg]',
  'right-[336px] bottom-[155px] h-[15px] w-[15px] -rotate-[20deg]',
] as const

export default async function NotFound () {
  const supabase = await createClient()
  const profile = await getSessionProfile(supabase)
  const user = profile === null
    ? null
    : { name: profile.name, avatarUrl: profile.avatar_url }

  return (
    <div className='flex min-h-dvh flex-col'>
      <TopNav user={user} />

      <main className='relative flex flex-1 flex-col items-center gap-[18px] px-16 pb-24 pt-[110px]'>
        {SPARKLE_MARKS.map((positionClass) => (
          <Sparkle
            key={positionClass}
            aria-hidden='true'
            className={`pointer-events-none absolute text-accent-primary ${positionClass}`}
          />
        ))}

        {/* Hedgehog Plate: 390×330, rotación -1.5°, stroke crayon 1.5 + sombra */}
        <div
          aria-hidden='true'
          className='relative mb-1.5 h-[330px] w-[390px] -rotate-[1.5deg] overflow-hidden rounded-xl border-[1.5px] border-crayon shadow-crayon'
        >
          <Image
            src='/images/generated-1781143385295.png'
            alt=''
            fill
            sizes='390px'
            className='object-cover'
          />
        </div>

        <p className='font-caption text-[13px] font-medium tracking-[2px] text-accent-primary'>
          ERROR 404
        </p>

        <h1 className='font-heading text-[48px] font-bold leading-[1.15] text-text-primary'>
          This page wandered off
        </h1>

        <p className='w-[440px] text-center font-body text-[15px] leading-[1.6] text-text-secondary'>
          It was here a moment ago. Maybe it went looking for a quieter corner —
          let&apos;s get you back to the stories.
        </p>

        <div className='flex items-center gap-3.5 pt-1.5'>
          <Button href='/'>Back home</Button>
          <Button variant='secondary' href='/search'>Search stories</Button>
        </div>
      </main>

      <Footer />
    </div>
  )
}
