import { Sparkle } from 'lucide-react'
import Image from 'next/image'

// Panel izquierdo de las pantallas auth (Auth Illustration Panel de
// WLzu1/c5vZ7X): width 620, story plate 440×480 rotada 2° CCW con stroke
// crayon + sombra, cita Playfair 21 itálica, caption Geist 12 y 4 sparkles
// decorativos absolutos. La imagen es la MISMA en ambas pantallas.
// Geometrías exactas en progress/explore_auth_sign_in_up.md.

export interface AuthIllustrationPanelProps {
  quote: string
  caption: string
}

const STORY_PLATE_SRC = '/images/generated-1781140858526.png'

// Posiciones absolutas (sobre el frame 620×900) y rotaciones del .pen.
const SPARKLES = [
  { size: 16, left: 60, top: 120, rotate: 10 },
  { size: 14, left: 540, top: 170, rotate: -15 },
  { size: 13, left: 80, top: 690, rotate: 25 },
  { size: 15, left: 520, top: 640, rotate: 0 },
] as const

export function AuthIllustrationPanel ({ quote, caption }: AuthIllustrationPanelProps) {
  return (
    // Solo desktop: en <768px la ilustración es el AuthPlate dentro del form.
    <aside className='relative flex w-[620px] shrink-0 flex-col items-center justify-center gap-7 px-[60px] max-md:hidden'>
      {SPARKLES.map((sparkle) => (
        <Sparkle
          key={`${sparkle.left}-${sparkle.top}`}
          aria-hidden='true'
          className='absolute text-accent-primary'
          style={{
            left: sparkle.left,
            top: sparkle.top,
            width: sparkle.size,
            height: sparkle.size,
            transform: `rotate(${sparkle.rotate}deg)`,
          }}
        />
      ))}
      <div className='relative h-[480px] w-[440px] -rotate-2 overflow-hidden rounded-xl border-[1.5px] border-crayon shadow-crayon'>
        <Image
          src={STORY_PLATE_SRC}
          alt=''
          fill
          sizes='440px'
          className='object-cover'
          priority
        />
      </div>
      <p className='w-[380px] text-center font-heading text-[21px] italic leading-normal text-text-primary'>
        {quote}
      </p>
      <p className='font-caption text-xs text-text-muted'>{caption}</p>
    </aside>
  )
}
