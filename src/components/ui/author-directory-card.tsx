import { ChevronRight } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { Avatar } from '@/components/ui/avatar'
import { FollowButton } from '@/components/ui/follow-button'
import { TransitionLink } from '@/components/ui/transition-link'
import { viewTransitionName } from '@/lib/motion/view-transition-name'

// Author Card del Authors Directory (J27HlC): surface-card + grain,
// radius-xl, sombra featured, padding [32,28], gap 10, centrada: avatar 76
// con stroke crayon 1.5, nombre Playfair 22/700, bio Inter 13 lh 1.5
// (line-clamp 2), stats Geist 12 muted REALES "N stories · N claps"
// (consistentes con el perfil, f12; sin followers fake) y Follow secondary
// 95×42. La card entera navega a /author/[username] vía stretched link del
// nombre; el Follow real (f52) queda encima con z-10 y no roba la navegación
// (es un <button>, no el stretched link; patrón del Author Result de /search).
// <768px (frame xUDZJ, f22): la card pasa a fila full-width — avatar 62 a la
// izquierda, datos alineados a la izquierda y chevron de navegación a la
// derecha; el Follow es solo-desktop (el frame mobile no lo dibuja).

export interface AuthorDirectoryCardProps {
  author: {
    /** id del autor (f52): estado del botón Follow en lote / detectar el
        propio viewer (no te sigues a ti mismo). */
    id: string
    username: string
    name: string
    avatar_url: string | null
    bio: string | null
    /** Posts published del autor (conteo real de getAuthorsDirectory). */
    stories: number
    /** Claps recibidos sobre sus posts published. */
    claps: number
  }
  /** id del viewer logueado (null = anónimo). Si coincide con el autor, no se
      muestra el botón Follow (no te sigues a ti mismo, igual que el perfil, f48). */
  viewerId: string | null
  /** ¿El viewer ya sigue a este autor? Estado inicial resuelto en lote
      (getFollowingAuthorIds) por la page /authors (f52). */
  isFollowing: boolean
}

const AVATAR_SIZE = 76

export function AuthorDirectoryCard ({ author, viewerId, isFollowing }: AuthorDirectoryCardProps) {
  const t = useTranslations('cards')
  const tAuthor = useTranslations('author')
  // Guarda defensiva (f33): sin username no construimos /author/ ni
  // /author/undefined (enlace roto que da 404). El filtro de >=1 post de
  // getAuthorsDirectory ya excluye las cuentas fantasma, pero el nombre se
  // degrada a texto plano si por lo que sea faltara el username.
  const hasUsername = typeof author.username === 'string' && author.username.length > 0
  // En la card del propio viewer no se muestra el botón Follow (no te sigues a
  // ti mismo, mismo criterio que el header del perfil, f48).
  const isOwnCard = viewerId !== null && viewerId === author.id

  return (
    <article className='motion-card-rise motion-hover-lift relative flex flex-col items-center gap-2.5 rounded-xl bg-surface-card bg-[url(/images/paper-grain.png)] bg-blend-multiply px-7 py-8 text-center shadow-featured max-md:flex-row max-md:gap-3.5 max-md:p-[18px] max-md:text-left'>
      {author.avatar_url !== null
        ? (
          <Avatar
            src={author.avatar_url}
            alt={author.name}
            size={AVATAR_SIZE}
            sizeMobile={62}
            // Shared element (f25): morfea hacia el avatar del perfil. Único
            // por username (un autor por card en el directorio).
            viewTransitionName={viewTransitionName('authorAvatar', author.username)}
            className='shrink-0 border-[1.5px] border-crayon'
          />
          )
        : (
          <span
            aria-hidden='true'
            className='h-[76px] w-[76px] shrink-0 rounded-full border-[1.5px] border-crayon bg-surface-secondary max-md:h-[62px] max-md:w-[62px]'
          />
          )}

      <div className='flex min-w-0 flex-col items-center gap-2.5 max-md:flex-1 max-md:items-start max-md:gap-1'>
        <h2 className='font-heading text-[22px] font-bold leading-[1.2] text-text-primary max-md:text-lg'>
          {hasUsername
            ? (
              <TransitionLink href={`/author/${author.username}`} className='after:absolute after:inset-0'>
                {author.name}
              </TransitionLink>
              )
            : author.name}
        </h2>

        {author.bio !== null && (
          <p className='line-clamp-2 font-body text-[13px] leading-[1.5] text-text-secondary max-md:line-clamp-1'>
            {author.bio}
          </p>
        )}

        <p className='font-caption text-xs text-text-muted'>
          {tAuthor('storiesAndClaps', {
            stories: t('stories', { count: author.stories }),
            claps: t('claps', { count: author.claps }),
          })}
        </p>
      </div>

      {/* Follow real (f52): client island sobre el botón del frame. Va por
          encima del stretched link (z-10) y no dispara la navegación (es un
          <button>, no el link). Solo-desktop (el frame mobile xUDZJ no lo
          dibuja). Oculto en la card propia. */}
      {!isOwnCard && hasUsername && (
        <span className='z-10 mt-1 max-md:hidden'>
          <FollowButton
            authorId={author.id}
            authorUsername={author.username}
            authorName={author.name}
            initialFollowing={isFollowing}
          />
        </span>
      )}

      {/* Chevron de la fila mobile (xUDZJ): afordancia de navegación, la
          acción real es el stretched link del nombre. */}
      <ChevronRight
        aria-hidden='true'
        className='hidden h-[18px] w-[18px] shrink-0 text-text-muted max-md:block'
      />
    </article>
  )
}
