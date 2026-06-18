import { ChevronRight } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { Avatar } from '@/components/ui/avatar'
import { FollowButton } from '@/components/ui/follow-button'
import { TransitionLink } from '@/components/ui/transition-link'
import { viewTransitionName } from '@/lib/motion/view-transition-name'

// Author Result de /search (LA8cn): card 560, surface-card + grain,
// radius-xl, sombra featured, padding [16,20], gap 14: avatar 48 con stroke
// crayon 1.5 + nombre Playfair 18/700 + tagline Geist 12 muted REAL
// ("Wrote N stories" published) + Follow secondary real (f52, reusa el
// FollowButton del header del perfil, f48). La card entera navega a
// /author/[username] vía stretched link del nombre; el Follow queda encima con
// z-10 y no roba la navegación (es un <button>, no el link).
// <768px (frame qadJm, f22): card full-width (padding [14,16]) con chevron
// de navegación a la derecha; el Follow es solo-desktop (el frame mobile no
// lo dibuja).

export interface AuthorResultCardProps {
  author: {
    /** id del autor (f52): estado del botón Follow en lote / detectar el
        propio viewer (no te sigues a ti mismo). */
    id: string
    username: string
    name: string
    avatar_url: string | null
    /** Posts published del autor (conteo real de searchAuthors). */
    stories: number
  }
  /** id del viewer logueado (null = anónimo). Si coincide con el autor, no se
      muestra el botón Follow (no te sigues a ti mismo, igual que el perfil, f48). */
  viewerId: string | null
  /** ¿El viewer ya sigue a este autor? Estado inicial resuelto en lote
      (getFollowingAuthorIds) por la page /search (f52). */
  isFollowing: boolean
}

const AVATAR_SIZE = 48

export function AuthorResultCard ({ author, viewerId, isFollowing }: AuthorResultCardProps) {
  const t = useTranslations('author')
  const tagline = t('wroteStories', { count: author.stories })
  // Guarda defensiva (f33): sin username no construimos /author/undefined.
  // searchAuthors ya excluye autores sin posts published; el nombre se
  // degrada a texto plano si faltara el username.
  const hasUsername = typeof author.username === 'string' && author.username.length > 0
  // En la card del propio viewer no se muestra el botón Follow (no te sigues a
  // ti mismo, mismo criterio que el header del perfil, f48).
  const isOwnCard = viewerId !== null && viewerId === author.id

  return (
    <article className='motion-hover-lift relative flex w-[560px] items-center gap-3.5 rounded-xl bg-surface-card bg-[url(/images/paper-grain.png)] bg-blend-multiply px-5 py-4 shadow-featured max-md:w-full max-md:gap-3 max-md:px-4 max-md:py-3.5'>
      {author.avatar_url !== null
        ? (
          <Avatar
            src={author.avatar_url}
            alt={author.name}
            size={AVATAR_SIZE}
            // Shared element (f25): morfea hacia el avatar del perfil. Único
            // por username (un autor por resultado de búsqueda).
            viewTransitionName={viewTransitionName('authorAvatar', author.username)}
            className='shrink-0 border-[1.5px] border-crayon'
          />
          )
        : (
          <span
            aria-hidden='true'
            className='h-12 w-12 shrink-0 rounded-full border-[1.5px] border-crayon bg-surface-secondary'
          />
          )}

      <div className='flex min-w-0 flex-1 flex-col gap-1'>
        <h3 className='font-heading text-lg font-bold leading-[1.2] text-text-primary'>
          {hasUsername
            ? (
              <TransitionLink href={`/author/${author.username}`} className='after:absolute after:inset-0'>
                {author.name}
              </TransitionLink>
              )
            : author.name}
        </h3>
        <p className='font-caption text-xs text-text-muted'>{tagline}</p>
      </div>

      {/* Follow real (f52): client island sobre el botón del frame. Va por
          encima del stretched link (z-10) y no dispara la navegación (es un
          <button>, no el link). Solo-desktop (el frame mobile qadJm no lo
          dibuja). Oculto en la card propia. */}
      {!isOwnCard && hasUsername && (
        <span className='z-10 shrink-0 max-md:hidden'>
          <FollowButton
            authorId={author.id}
            authorUsername={author.username}
            authorName={author.name}
            initialFollowing={isFollowing}
          />
        </span>
      )}

      {/* Chevron de la fila mobile (qadJm): afordancia de navegación, la
          acción real es el stretched link del nombre. */}
      <ChevronRight
        aria-hidden='true'
        className='hidden h-[18px] w-[18px] shrink-0 text-text-muted max-md:block'
      />
    </article>
  )
}
