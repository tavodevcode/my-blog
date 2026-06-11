import { Sparkle } from 'lucide-react'
import { Avatar } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'

// Profile Header IUrky del frame Author Profile (n48PY): avatar 116 con
// stroke crayon 2 + sombra, nombre Playfair 42, bio Inter 16 w520 y stats.
// Estructura exacta y decisiones en progress/explore_author_profile.md:
// stats REALES "N stories · N claps" (no hay follows en el esquema, nada de
// followers fake) y Follow/Message deshabilitados honestos con title.
// Componente puro: recibe autor y stats por props, cero fetching.

export interface AuthorProfileHeaderProps {
  author: {
    name: string
    bio: string | null
    avatar_url: string | null
  }
  stats: {
    stories: number
    claps: number
  }
}

const AVATAR_SIZE = 116

// Sparkles decorativos absolutos del header (15@(420,70) rot10,
// 13@(990,90) rot-15, 12@(470,210) rot25).
const SPARKLE_MARKS = [
  'left-[420px] top-[70px] h-[15px] w-[15px] rotate-[10deg]',
  'left-[990px] top-[90px] h-[13px] w-[13px] -rotate-[15deg]',
  'left-[470px] top-[210px] h-3 w-3 rotate-[25deg]',
] as const

function countLabel (count: number, singular: string): string {
  return `${count} ${count === 1 ? singular : `${singular.replace(/y$/, 'ie')}s`}`
}

export function AuthorProfileHeader ({ author, stats }: AuthorProfileHeaderProps) {
  return (
    <header className='relative flex flex-col items-center gap-[18px] px-[120px] pb-10 pt-14'>
      {SPARKLE_MARKS.map((positionClass) => (
        <Sparkle
          key={positionClass}
          aria-hidden='true'
          className={`pointer-events-none absolute text-accent-primary ${positionClass}`}
        />
      ))}

      {/* Big Avatar: ellipse 116 con stroke crayon 2px + sombra crayon */}
      {author.avatar_url !== null
        ? (
          <Avatar
            src={author.avatar_url}
            alt=''
            size={AVATAR_SIZE}
            className='border-2 border-crayon shadow-crayon'
          />
          )
        : (
          <span
            aria-hidden='true'
            className='h-[116px] w-[116px] rounded-full border-2 border-crayon bg-surface-secondary shadow-crayon'
          />
          )}

      <h1 className='font-heading text-[42px] font-bold leading-[1.15] text-text-primary'>
        {author.name}
      </h1>

      {author.bio !== null && (
        <p className='w-[520px] text-center font-body text-base leading-[1.6] text-text-secondary'>
          {author.bio}
        </p>
      )}

      <p className='flex items-center gap-2.5 font-caption text-[13px] font-medium text-text-primary'>
        {countLabel(stats.stories, 'story')}
        <span aria-hidden='true' className='h-[3px] w-[3px] rounded-full bg-text-muted' />
        {countLabel(stats.claps, 'clap')}
      </p>

      {/* Follow/Message visuales: deshabilitados honestos (sin backend de
          follows/mensajes), mismo patrón que el Follow de la bio card (f7) */}
      <div className='flex items-center gap-3.5 pt-1.5'>
        <Button disabled title='Following authors is not available yet'>
          Follow
        </Button>
        <Button variant='secondary' disabled title='Messaging authors is not available yet'>
          Message
        </Button>
      </div>
    </header>
  )
}
