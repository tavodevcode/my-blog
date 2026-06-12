import type { Metadata } from 'next'
import { AuthorDirectoryCard } from '@/components/ui/author-directory-card'
import { Button } from '@/components/ui/button'
import { getAuthorsDirectory } from '@/lib/queries/get-authors-directory'
import { createClient } from '@/lib/supabase/server'

// Authors Directory fiel al frame J27HlC: Authors Header (kicker THE PEOPLE,
// título Playfair 54, descripción estática del diseño y stats) + Authors
// Grid 3-col de Author Cards + Writers CTA. El Nav (Authors activo por la
// ruta) y el Footer los pone el layout del grupo (main) (f3). Decisiones en
// progress/explore_authors_directory.md: stats del header REALES
// "N writers · N stories" (el diseño trae países, sin datos en el esquema);
// copy del CTA estático de marketing (precedente trust line f6); orden
// stories desc con desempate alfabético (lo resuelve la query).

const PAGE_DESCRIPTION =
  'The writers behind the stories — people who notice things slowly and write them down carefully.'

export function generateMetadata (): Metadata {
  return {
    title: 'Authors — gusblog',
    description: PAGE_DESCRIPTION,
  }
}

function countLabel (count: number, singular: string, plural: string): string {
  return `${count} ${count === 1 ? singular : plural}`
}

export default async function AuthorsPage () {
  const supabase = await createClient()
  const authors = await getAuthorsDirectory(supabase)

  // Stats reales sin queries extra: writers = profiles listados y stories =
  // suma de los posts published por autor (total de posts published).
  const writers = authors.length
  const stories = authors.reduce((sum, author) => sum + author.stories, 0)

  return (
    <main>
      <header className='flex flex-col items-center gap-3.5 px-[120px] pb-10 pt-[52px]'>
        <span className='font-caption text-xs font-medium tracking-[1.5px] text-text-muted'>
          THE PEOPLE
        </span>

        <h1 className='font-heading text-[54px] font-bold leading-[1.15] text-text-primary'>
          Authors
        </h1>

        <p className='w-[520px] text-center font-body text-base leading-[1.6] text-text-secondary'>
          {PAGE_DESCRIPTION}
        </p>

        <p className='flex items-center gap-2.5 font-caption text-[13px] font-medium text-text-primary'>
          {countLabel(writers, 'writer', 'writers')}
          <span aria-hidden='true' className='h-[3px] w-[3px] rounded-full bg-text-muted' />
          {countLabel(stories, 'story', 'stories')}
        </p>
      </header>

      <section aria-label='All authors' className='px-[120px] pb-16 pt-6'>
        <div className='grid grid-cols-3 gap-10'>
          {authors.map((author) => (
            <AuthorDirectoryCard key={author.username} author={author} />
          ))}
        </div>
      </section>

      <section aria-label='Become a writer' className='px-[120px] pb-[72px]'>
        <div className='flex flex-col items-center gap-3.5 rounded-xl border-[1.5px] border-crayon bg-accent-secondary bg-[url(/images/paper-grain.png)] bg-blend-multiply px-16 py-11 text-center shadow-crayon'>
          <h2 className='font-heading text-[30px] font-bold leading-[1.2] text-text-primary'>
            Writing looks good on you
          </h2>
          <p className='font-body text-[15px] leading-[1.6] text-text-secondary'>
            Join 38 writers telling slow stories to 18,000 readers.
          </p>
          <div className='pt-2'>
            <Button href='/signup' className='h-[42px] w-[166px]'>
              Become a writer
            </Button>
          </div>
        </div>
      </section>
    </main>
  )
}
