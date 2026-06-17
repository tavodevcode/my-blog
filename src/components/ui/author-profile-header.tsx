import { Sparkle } from 'lucide-react'
import { Avatar } from '@/components/ui/avatar'
import { FollowButton } from '@/components/ui/follow-button'
import { sharedElementStyle, viewTransitionName } from '@/lib/motion/view-transition-name'

// Profile Header IUrky del frame Author Profile (n48PY): avatar 116 con
// stroke crayon 2 + sombra, nombre Playfair 42, bio Inter 16 w520 y stats.
// Estructura en progress/explore_author_profile.md. Stats REALES desde la DB:
// el frame muestra "stories · followers · following"; con el sistema de follows
// de la f48 reflejamos followers REALES (antes era "N claps", sustituto sin
// tabla follows). Se mantiene en 2 stats como el resto del repo (decisión en
// progress/impl_follow_system.md). El botón Follow es un client island real
// (FollowButton); el botón Message se quitó (no hay backend de mensajería, f48).
// Componente (server) puro: recibe autor, stats y estado de follow por props.

export interface AuthorProfileHeaderProps {
  author: {
    /** id del autor (para la fila follows / detectar el perfil propio). */
    id: string
    /** Ancla del shared element del avatar (author-avatar-<username>, f25). */
    username: string
    name: string
    bio: string | null
    avatar_url: string | null
  }
  stats: {
    stories: number
    followers: number
  }
  /** id del viewer logueado (null = anónimo). Si coincide con el autor, no se
      muestra el botón Follow (no te sigues a ti mismo). */
  viewerId: string | null
  /** ¿El viewer ya sigue a este autor? Estado inicial del botón Follow. */
  viewerFollowing: boolean
}

const AVATAR_SIZE = 116

// Sparkles decorativos absolutos del header (15@(420,70) rot10,
// 13@(990,90) rot-15, 12@(470,210) rot25).
const SPARKLE_MARKS = [
  'left-[420px] top-[70px] h-[15px] w-[15px] rotate-[10deg]',
  'left-[990px] top-[90px] h-[13px] w-[13px] -rotate-[15deg]',
  'left-[470px] top-[210px] h-3 w-3 rotate-[25deg]',
] as const

// Pluraliza "story"→"stories" (y→ies) y palabras regulares ("follower"→
// "followers") por sufijo simple.
function countLabel (count: number, singular: string): string {
  if (count === 1) return `${count} ${singular}`
  const plural = singular.endsWith('y') ? `${singular.slice(0, -1)}ies` : `${singular}s`
  return `${count} ${plural}`
}

// <768px (M Profile Header de tC60Z, f22): padding [28,16,24,16], gap 12,
// avatar 92, nombre 30, tagline 14/1.55 a 300w, acciones gap 12. Los
// sparkles decorativos son solo-desktop: sus posiciones absolutas (420/990px)
// caen fuera del viewport 390 y generarían scroll horizontal.
export function AuthorProfileHeader ({ author, stats, viewerId, viewerFollowing }: AuthorProfileHeaderProps) {
  const isOwnProfile = viewerId !== null && viewerId === author.id
  return (
    <header className='relative flex flex-col items-center gap-[18px] px-[120px] pb-10 pt-14 max-md:gap-3 max-md:px-4 max-md:pb-6 max-md:pt-7'>
      {SPARKLE_MARKS.map((positionClass) => (
        <Sparkle
          key={positionClass}
          aria-hidden='true'
          className={`pointer-events-none absolute text-accent-primary max-md:hidden ${positionClass}`}
        />
      ))}

      {/* Big Avatar: ellipse 116 (92 mobile) con stroke crayon 2px + sombra.
          Destino del shared element del avatar (f25): morfea desde la card de
          autor de origen (author-avatar-<username>). */}
      {author.avatar_url !== null
        ? (
          <Avatar
            src={author.avatar_url}
            alt={author.name}
            size={AVATAR_SIZE}
            sizeMobile={92}
            viewTransitionName={viewTransitionName('authorAvatar', author.username)}
            className='border-2 border-crayon shadow-crayon'
          />
          )
        : (
          // A-005: el placeholder es el retrato primario del autor en su propia
          // página. En vez de un círculo aria-hidden vacío, monograma visible
          // (inicial del nombre) con alternativa textual, igual que UserMenu/
          // AvatarPicker. text-primary sobre surface-secondary = 9.46 light /
          // 10.14 dark (AA ✓).
          <span
            role='img'
            aria-label={`${author.name}, sin foto de perfil`}
            style={sharedElementStyle('authorAvatar', author.username)}
            className='flex h-[116px] w-[116px] items-center justify-center rounded-full border-2 border-crayon bg-surface-secondary font-heading text-5xl font-bold text-text-primary shadow-crayon max-md:h-[92px] max-md:w-[92px] max-md:text-4xl'
          >
            {author.name.charAt(0).toUpperCase()}
          </span>
          )}

      <h1 className='font-heading text-[42px] font-bold leading-[1.15] text-text-primary max-md:text-[30px]'>
        {author.name}
      </h1>

      {author.bio !== null && (
        <p className='w-[520px] text-center font-body text-base leading-[1.6] text-text-secondary max-md:w-[300px] max-md:max-w-full max-md:text-sm max-md:leading-[1.55]'>
          {author.bio}
        </p>
      )}

      <p className='flex items-center gap-2.5 font-caption text-[13px] font-medium text-text-primary max-md:gap-2'>
        {countLabel(stats.stories, 'story')}
        <span aria-hidden='true' className='h-[3px] w-[3px] rounded-full bg-text-muted' />
        {countLabel(stats.followers, 'follower')}
      </p>

      {/* Follow real (f48): client island con estado Follow/Following persistido
          en la tabla follows; anónimo → la action redirige a /signin. El botón
          Message se quitó (no hay backend de mensajería). En el perfil propio no
          se muestra (no te sigues a ti mismo). */}
      {!isOwnProfile && (
        <div className='flex items-center gap-3.5 pt-1.5 max-md:gap-3 max-md:pt-1'>
          <FollowButton
            authorId={author.id}
            authorUsername={author.username}
            authorName={author.name}
            initialFollowing={viewerFollowing}
          />
        </div>
      )}
    </header>
  )
}
