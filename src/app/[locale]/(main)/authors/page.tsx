import { getTranslations } from 'next-intl/server'
import type { Metadata } from 'next'
import { AuthorDirectoryCard } from '@/components/ui/author-directory-card'
import { Button } from '@/components/ui/button'
import { getAuthorsDirectory } from '@/lib/queries/get-authors-directory'
import { getFollowingAuthorIds } from '@/lib/queries/get-following'
import { localizedAlternates } from '@/lib/seo/alternates'
import { createClient } from '@/lib/supabase/server'

// Authors Directory fiel al frame J27HlC: Authors Header (kicker THE PEOPLE,
// título Playfair 54, descripción estática del diseño y stats) + Authors
// Grid 3-col de Author Cards + Writers CTA. El Nav (Authors activo por la
// ruta) y el Footer los pone el layout del grupo (main) (f3). Decisiones en
// progress/explore_authors_directory.md: stats del header REALES
// "N writers · N stories" (el diseño trae países, sin datos en el esquema);
// copy del CTA estático de marketing (precedente trust line f6); orden
// stories desc con desempate alfabético (lo resuelve la query).

export async function generateMetadata (
  { params }: { params: Promise<{ locale: string }> }
): Promise<Metadata> {
  const { locale } = await params
  const t = await getTranslations({ locale, namespace: 'metadata.authors' })
  return {
    title: t('title'),
    description: t('description'),
    alternates: localizedAlternates(locale, '/authors'),
  }
}

export default async function AuthorsPage () {
  const t = await getTranslations('authorsDirectory')
  const tCards = await getTranslations('cards')
  const supabase = await createClient()
  // Viewer (para el estado y el "perfil propio" del botón Follow, f52).
  const { data: { user } } = await supabase.auth.getUser()
  const viewerId = user?.id ?? null

  // Estado de follow EN LOTE (f52): un solo getFollowingAuthorIds → Set, sin
  // N+1 por card (anon → [] sin tocar la DB).
  const [authors, followingIds] = await Promise.all([
    getAuthorsDirectory(supabase),
    getFollowingAuthorIds(supabase, viewerId),
  ])
  const followingSet = new Set(followingIds)

  // Stats reales sin queries extra: writers = profiles listados y stories =
  // suma de los posts published por autor (total de posts published).
  const writers = authors.length
  const stories = authors.reduce((sum, author) => sum + author.stories, 0)

  // <768px (frame xUDZJ, f22): header centrado compacto (kicker 11, título
  // 38, desc 14/1.55 a 320w, SIN línea de stats), lista de cards 1 col
  // full-width y CTA accent-secondary sin el sub de marketing.
  return (
    <main id='main' tabIndex={-1}>
      <header className='flex flex-col items-center gap-3.5 px-[120px] pb-10 pt-[52px] max-md:gap-2.5 max-md:px-4 max-md:pb-5 max-md:pt-7'>
        <span className='font-caption text-xs font-medium tracking-[1.5px] text-text-muted max-md:text-[11px]'>
          {t('kicker')}
        </span>

        <h1 className='font-heading text-[54px] font-bold leading-[1.15] text-text-primary max-md:text-[38px]'>
          {t('title')}
        </h1>

        <p className='w-[520px] text-center font-body text-base leading-[1.6] text-text-secondary max-md:w-[320px] max-md:max-w-full max-md:text-sm max-md:leading-[1.55]'>
          {t('description')}
        </p>

        <p className='flex items-center gap-2.5 font-caption text-[13px] font-medium text-text-primary max-md:hidden'>
          {tCards('writers', { count: writers })}
          <span aria-hidden='true' className='h-[3px] w-[3px] rounded-full bg-text-muted' />
          {tCards('stories', { count: stories })}
        </p>
      </header>

      <section aria-label={t('allAuthors')} className='px-[120px] pb-16 pt-6 max-md:px-4 max-md:pb-7 max-md:pt-3'>
        <div className='grid grid-cols-3 gap-10 max-md:grid-cols-1 max-md:gap-5'>
          {authors.map((author) => (
            <AuthorDirectoryCard
              key={author.username}
              author={author}
              viewerId={viewerId}
              isFollowing={followingSet.has(author.id)}
            />
          ))}
        </div>
      </section>

      <section aria-label={t('becomeWriterSection')} className='px-[120px] pb-[72px] max-md:px-4 max-md:pb-7'>
        <div className='flex flex-col items-center gap-3.5 rounded-xl border-[1.5px] border-crayon bg-accent-secondary bg-[url(/images/paper-grain.png)] bg-blend-multiply px-16 py-11 text-center shadow-crayon max-md:gap-2.5 max-md:px-5 max-md:py-6'>
          <h2 className='font-heading text-[30px] font-bold leading-[1.2] text-text-primary max-md:text-[22px]'>
            {t('ctaTitle')}
          </h2>
          <p className='font-body text-[15px] leading-[1.6] text-text-secondary max-md:hidden'>
            {t('ctaDescription')}
          </p>
          <div className='pt-2 max-md:pt-0.5'>
            <Button href='/signup' className='h-[42px] w-[166px]'>
              {t('becomeWriter')}
            </Button>
          </div>
        </div>
      </section>
    </main>
  )
}
