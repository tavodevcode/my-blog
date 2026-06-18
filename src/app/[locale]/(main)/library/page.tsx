import { getLocale } from 'next-intl/server'
import { redirect } from 'next/navigation'
import type { Metadata } from 'next'
import { localizedPath } from '@/i18n/server-redirect'
import { LibraryHint } from '@/components/ui/library-hint'
import { LibraryTabs } from '@/components/ui/library-tabs'
import { PostCard } from '@/components/ui/post-card'
import { getLibraryBookmarks } from '@/lib/queries/get-library-bookmarks'
import { getSessionProfile } from '@/lib/queries/get-session-profile'
import { readingTimeMinutes } from '@/lib/reading-time'
import { formatSavedLabel } from '@/lib/saved-date'
import { createClient } from '@/lib/supabase/server'

// Your Library (feature 17), fiel al frame N5LvLh: header a la izquierda +
// tabs (Saved stories activo) + count real + grid 3-col de cards guardadas
// (meta "Saved {relativo}") + hint. Ruta protegida: el middleware (f8)
// redirige a /signin sin sesión; el redirect de aquí es el cinturón (patrón
// f10). Estado vacío = "No stories saved yet" + hint (decisión en
// progress/explore_your_library.md: el .pen no trae frame vacío).

const PAGE_DESCRIPTION = 'Stories you bookmarked to read slowly, later, with tea.'

export function generateMetadata (): Metadata {
  return {
    title: 'Your library — gusblog',
    description: PAGE_DESCRIPTION,
  }
}

function savedCountLabel (stories: number, minutes: number): string {
  const storiesPart = `${stories} ${stories === 1 ? 'story' : 'stories'} saved`
  const minutesPart = `about ${minutes} ${minutes === 1 ? 'minute' : 'minutes'} of reading`
  return `${storiesPart} · ${minutesPart}`
}

export default async function LibraryPage () {
  const supabase = await createClient()
  const profile = await getSessionProfile(supabase)
  if (profile === null) redirect(localizedPath(await getLocale(), '/signin'))

  const bookmarks = await getLibraryBookmarks(supabase)
  // Suma real de tiempos de lectura (util de la f6), sin campos inventados.
  const totalMinutes = bookmarks.reduce(
    (sum, bookmark) => sum + readingTimeMinutes(bookmark.post.content), 0
  )

  return (
    <main id='main' tabIndex={-1}>
      {/* Mobile (XUkWY): header [24,16,16,16] gap 6, título 32 y el count
          caption 12 como sub (la descripción es solo desktop). */}
      <header className='flex flex-col gap-3 px-[120px] pb-8 pt-[52px] max-md:gap-1.5 max-md:px-4 max-md:pb-4 max-md:pt-6'>
        <h1 className='font-heading text-[44px] font-bold leading-[1.15] text-text-primary max-md:text-[32px]'>
          Your library
        </h1>
        <p className='font-body text-[15px] leading-[1.6] text-text-secondary max-md:hidden'>
          {PAGE_DESCRIPTION}
        </p>
        {bookmarks.length > 0 && (
          <p className='hidden font-caption text-xs text-text-muted max-md:block'>
            {savedCountLabel(bookmarks.length, totalMinutes)}
          </p>
        )}
      </header>

      <div className='px-[120px] max-md:px-4'>
        <LibraryTabs />
      </div>

      <section aria-label='Saved stories' className='flex flex-col gap-6 px-[120px] pb-[72px] pt-9 max-md:px-4 max-md:pb-7 max-md:pt-5'>
        {bookmarks.length === 0
          ? <p className='font-caption text-[13px] text-text-muted'>No stories saved yet</p>
          : (
            <>
              {/* El count vive en el header en mobile (frame XUkWY). */}
              <p className='font-caption text-[13px] text-text-muted max-md:hidden'>
                {savedCountLabel(bookmarks.length, totalMinutes)}
              </p>
              <div className='grid grid-cols-3 gap-x-10 gap-y-12 max-md:grid-cols-1 max-md:gap-y-8'>
                {bookmarks.map((bookmark) => (
                  <PostCard
                    key={bookmark.post.slug}
                    post={bookmark.post}
                    bookmarked
                    meta={formatSavedLabel(bookmark.saved_at)}
                  />
                ))}
              </div>
            </>
            )}
        <LibraryHint />
      </section>
    </main>
  )
}
