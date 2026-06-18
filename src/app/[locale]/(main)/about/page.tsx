import { Bird, Feather, HeartHandshake } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import type { Metadata } from 'next'
import Image from 'next/image'
import { Button } from '@/components/ui/button'

// About fiel al frame m30S7a: hero (kicker + título + intro + About Plate),
// Values (3 cards con Value Mark), Numbers row y CTA. Página 100% ESTÁTICA:
// todo el copy (incluidos los números de marketing, precedente trust line f6)
// sale del diseño tal cual. El Nav (About activo por la ruta /about) y el
// Footer los pone el layout del grupo (main) (f3). Estructura exacta en
// progress/explore_about_page.md.

const PAGE_INTRO =
  'gusblog is a small publishing house disguised as a website. No feeds that never end, no metrics that shout. Just writers who take their time, and readers who appreciate that.'

interface ValueCardContent {
  icon: LucideIcon
  title: string
  description: string
}

const VALUES: readonly ValueCardContent[] = [
  {
    icon: HeartHandshake,
    title: 'Be kind',
    description:
      'Comments are letters, not megaphones. We edit for warmth and read twice before replying.',
  },
  {
    icon: Feather,
    title: 'Write honestly',
    description:
      'No growth hacks, no content strategies. Write the thing you would want to find.',
  },
  {
    icon: Bird,
    title: 'No noise',
    description:
      'One newsletter a week. No pop-ups, no autoplay, nothing that blinks at you.',
  },
]

const NUMBERS: ReadonlyArray<{ value: string, label: string }> = [
  { value: '2,400', label: 'writers' },
  { value: '18k', label: 'weekly readers' },
  { value: '1', label: 'good story every Sunday' },
]

export function generateMetadata (): Metadata {
  return {
    title: 'About — gusblog',
    description: PAGE_INTRO,
  }
}

// Value Mark 44×44: la MISMA geometry del crayon circle del logo (viewBox 32)
// escalada a 44, fill accent-secondary y stroke crayon 1.3 (0.95 en unidades
// del viewBox porque se escala ×44/32), con el icono lucide 20 centrado.
function ValueMark ({ icon: Icon }: { icon: LucideIcon }) {
  return (
    <span className='relative flex h-11 w-11 items-center justify-center'>
      <svg
        aria-hidden='true'
        viewBox='0 0 32 32'
        className='absolute inset-0 h-full w-full overflow-visible'
      >
        <path
          d='M16 2.2c7-0.7 13.5 4.8 13.8 13.3 0.2 8.5-5.8 14.7-14.1 14.3-7.7-0.3-13.5-5.8-13.3-14 0.2-7.8 6.6-13 13.6-13.6z'
          className='fill-accent-secondary stroke-crayon'
          strokeWidth={0.95}
          strokeLinejoin='round'
        />
      </svg>
      <Icon aria-hidden='true' className='relative h-5 w-5 text-text-primary' />
    </span>
  )
}

// <768px (M Values de E4IT27, f22): la card pasa a fila full-width — mark a
// la izquierda y título+texto alineados a la izquierda (padding 16, gap 14).
function ValueCard ({ icon, title, description }: ValueCardContent) {
  return (
    <article className='flex flex-1 flex-col items-center gap-3 rounded-xl bg-surface-card bg-[url(/images/paper-grain.png)] bg-blend-multiply p-7 text-center shadow-featured max-md:flex-row max-md:items-center max-md:gap-3.5 max-md:p-4 max-md:text-left'>
      <ValueMark icon={icon} />
      <div className='flex min-w-0 flex-col items-center gap-3 max-md:flex-1 max-md:items-start max-md:gap-1'>
        <h3 className='font-heading text-[21px] font-bold text-text-primary max-md:text-[17px]'>{title}</h3>
        <p className='font-body text-sm leading-[1.6] text-text-secondary max-md:text-[13px] max-md:leading-[1.5]'>{description}</p>
      </div>
    </article>
  )
}

// <768px (frame E4IT27, f22): hero centrado compacto (kicker 11, título
// 32/1.18, intro 14/1.6 a 330w, plate full-width 200h rotado −1.5°), values
// 1 col, numbers 3 col compactos (padding [0,32,28,32]) y CTA solo con
// Start writing (el frame recorta Read stories).
export default function AboutPage () {
  return (
    <main id='main' tabIndex={-1}>
      <header className='flex flex-col items-center gap-[18px] px-[120px] pb-12 pt-14 max-md:gap-3.5 max-md:px-4 max-md:pb-6 max-md:pt-7'>
        <span className='font-caption text-xs font-medium tracking-[1.5px] text-text-muted max-md:text-[11px]'>
          ABOUT GUSBLOG
        </span>

        <h1 className='w-[720px] text-center font-heading text-[50px] font-bold leading-[1.15] text-text-primary max-md:w-full max-md:text-[32px] max-md:leading-[1.18]'>
          A quiet corner of the internet
        </h1>

        <p className='w-[580px] text-center font-body text-[17px] leading-[1.7] text-text-secondary max-md:w-[330px] max-md:max-w-full max-md:text-sm max-md:leading-[1.6]'>
          {PAGE_INTRO}
        </p>

        {/* About Plate 860×380 (full-width 200h rotado −1.5° en mobile):
            ilustración decorativa rotada con stroke y sombra crayon (los
            lectores de pantalla ya tienen la intro). */}
        <div
          aria-hidden='true'
          className='h-[380px] w-[860px] rotate-[1.5deg] overflow-hidden rounded-xl border-[1.5px] border-crayon shadow-crayon max-md:h-[200px] max-md:w-full max-md:-rotate-[1.5deg]'
        >
          <Image
            src='/images/generated-1781142970070.png'
            alt=''
            width={860}
            height={380}
            className='h-full w-full object-cover'
          />
        </div>
      </header>

      <section
        aria-label='Our quiet terms'
        className='flex flex-col items-center gap-8 px-[120px] pb-14 pt-6 max-md:items-stretch max-md:gap-4 max-md:px-4 max-md:pb-6 max-md:pt-2'
      >
        <h2 className='font-heading text-[30px] font-bold leading-[1.2] text-text-primary max-md:text-[22px]'>
          Our quiet terms
        </h2>
        <div className='flex w-full items-stretch gap-10 max-md:flex-col max-md:gap-4'>
          {VALUES.map((value) => (
            <ValueCard key={value.title} {...value} />
          ))}
        </div>
      </section>

      <section
        aria-label='gusblog in numbers'
        className='flex items-start justify-between px-[220px] pb-14 pt-4 max-md:px-8 max-md:pb-7 max-md:pt-0'
      >
        {NUMBERS.map(({ value, label }) => (
          <div key={label} className='flex flex-col items-center gap-1 max-md:gap-0.5'>
            <p className='font-heading text-[44px] font-bold leading-[1.1] text-accent-text max-md:text-[30px]'>
              {value}
            </p>
            <p className='text-center font-caption text-[13px] text-text-muted max-md:text-[11px]'>{label}</p>
          </div>
        ))}
      </section>

      <section
        aria-label='Pull up a chair'
        className='flex flex-col items-center gap-4 px-[120px] pb-[72px] max-md:gap-3 max-md:px-4 max-md:pb-7'
      >
        <h2 className='font-heading text-[30px] font-bold leading-[1.2] text-text-primary max-md:text-[22px]'>
          Pull up a chair
        </h2>
        <div className='flex items-center gap-3.5'>
          <Button href='/write' className='h-[42px] w-[138px]'>
            Start writing
          </Button>
          <Button variant='secondary' href='/' className='h-[42px] w-[131px] max-md:hidden'>
            Read stories
          </Button>
        </div>
      </section>
    </main>
  )
}
