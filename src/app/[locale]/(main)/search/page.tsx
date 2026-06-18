import { getTranslations } from 'next-intl/server'
import type { Metadata } from 'next'
import { AuthorResultCard } from '@/components/ui/author-result-card'
import { FeedGrid } from '@/components/ui/feed-grid'
import { SearchEmptyState } from '@/components/ui/search-empty-state'
import { SearchField } from '@/components/ui/search-field'
import { TagPill } from '@/components/ui/tag-pill'
import { getBookmarkedPostIds } from '@/lib/queries/get-bookmarked-post-ids'
import { getFollowingAuthorIds } from '@/lib/queries/get-following'
import { getTopTopics } from '@/lib/queries/get-top-topics'
import { searchAuthors } from '@/lib/queries/search-authors'
import { searchPosts } from '@/lib/queries/search-posts'
import { searchTopics } from '@/lib/queries/search-topics'
import { searchSummaryLine } from '@/lib/search-summary'
import { localizedAlternates } from '@/lib/seo/alternates'
import { createClient } from '@/lib/supabase/server'

// Búsqueda fiel a LA8cn (resultados) y FKUgJ (empty). Server Component: lee
// searchParams.q y compone Search Head (Big Search Field + Result Count) +
// Search Body con STORIES/AUTHORS/TOPICS — las secciones sin resultados se
// omiten (sin labels huérfanos) — o el empty state cuando nada matchea.
// Decisiones (progress/explore_search.md): STORIES reutiliza FeedGrid, que
// muestra 6 y expande con el patrón de la f6 (LA8cn enseña una sola fila;
// con muchos matches el expand evita una página kilométrica); las
// sugerencias del empty son los 3 topics REALES con más posts (getTopTopics).
// El Nav (search pill → /search, f3) y el Footer los pone el layout (main).

interface SearchPageProps {
  searchParams: Promise<{ q?: string | string[] }>
}

async function readQuery (searchParams: SearchPageProps['searchParams']): Promise<string> {
  const { q } = await searchParams
  const raw = Array.isArray(q) ? q[0] ?? '' : q ?? ''
  return raw.trim()
}

export async function generateMetadata (
  { params, searchParams }: SearchPageProps & { params: Promise<{ locale: string }> }
): Promise<Metadata> {
  const { locale } = await params
  const query = await readQuery(searchParams)
  const t = await getTranslations({ locale, namespace: 'metadata.search' })
  return {
    title: query === '' ? t('title') : t('titleWithQuery', { query }),
    alternates: localizedAlternates(locale, '/search'),
  }
}

// Kicker de sección del Search Body (Geist 12/500, letter-spacing 1, muted;
// 11px en el frame mobile qadJm).
function SectionLabel ({ children }: { children: string }) {
  return (
    <h2 className='font-caption text-xs font-medium tracking-[1px] text-text-muted max-md:text-[11px]'>
      {children}
    </h2>
  )
}

export default async function SearchPage ({ searchParams }: SearchPageProps) {
  const t = await getTranslations('states.search')
  const tCards = await getTranslations('cards')
  const query = await readQuery(searchParams)
  const supabase = await createClient()

  const [posts, authors, topics] = query === ''
    ? [[], [], []]
    : await Promise.all([
      searchPosts(supabase, query),
      searchAuthors(supabase, query),
      searchTopics(supabase, query),
    ])

  const nothingMatches =
    query !== '' && posts.length === 0 && authors.length === 0 && topics.length === 0
  const suggestions = nothingMatches ? await getTopTopics(supabase, 3) : []
  const bookmarkedPostIds = posts.length > 0
    ? await getBookmarkedPostIds(supabase, posts.map((post) => post.id))
    : []

  // Viewer + estado de follow EN LOTE para las cards de autor (f52): un solo
  // getFollowingAuthorIds → Set (anon → [] sin tocar la DB; sin autores en los
  // resultados ni siquiera se consulta).
  const { data: { user } } = await supabase.auth.getUser()
  const viewerId = user?.id ?? null
  const followingSet = authors.length > 0
    ? new Set(await getFollowingAuthorIds(supabase, viewerId))
    : new Set<string>()

  // <768px (frames qadJm/Tyr47, f22): SIN MobileNav (lo omite el propio
  // componente en /search) — la cabecera es el campo full-width 46h con el
  // contador debajo; el empty state se centra verticalmente en el hueco
  // libre (main flex-col + section flex-1, como el frame Tyr47 de 880h).
  return (
    <main id='main' tabIndex={-1} className='max-md:flex max-md:min-h-full max-md:flex-col'>
      <section
        aria-label={t('searchLabel')}
        className='flex flex-col items-center gap-3.5 px-[120px] pb-9 pt-12 max-md:gap-2.5 max-md:px-4 max-md:pb-4 max-md:pt-3'
      >
        <SearchField initialQuery={query} />
        <p className='font-caption text-[13px] text-text-muted max-md:text-xs'>
          {searchSummaryLine(query, {
            stories: posts.length,
            authors: authors.length,
            topics: topics.length,
          }, t, tCards)}
        </p>
      </section>

      {nothingMatches && (
        <section
          aria-label={t('noResultsLabel')}
          className='px-[120px] pb-[72px] pt-4 max-md:flex max-md:flex-1 max-md:flex-col max-md:justify-center max-md:px-4 max-md:pb-7 max-md:pt-0'
        >
          <SearchEmptyState suggestions={suggestions} />
        </section>
      )}

      {(posts.length > 0 || authors.length > 0 || topics.length > 0) && (
        <div className='flex flex-col gap-9 px-[120px] pb-[72px] pt-4 max-md:gap-6 max-md:px-4 max-md:pb-7 max-md:pt-2'>
          {posts.length > 0 && (
            <section aria-label={t('storiesMatching')} className='flex flex-col gap-5'>
              <SectionLabel>{t('storiesSection')}</SectionLabel>
              <FeedGrid posts={posts} bookmarkedPostIds={bookmarkedPostIds} />
            </section>
          )}

          {authors.length > 0 && (
            <section aria-label={t('authorsMatching')} className='flex flex-col gap-5'>
              <SectionLabel>{t('authorsSection')}</SectionLabel>
              <div className='flex flex-col gap-4'>
                {authors.map((author) => (
                  <AuthorResultCard
                    key={author.username}
                    author={author}
                    viewerId={viewerId}
                    isFollowing={followingSet.has(author.id)}
                  />
                ))}
              </div>
            </section>
          )}

          {topics.length > 0 && (
            <section aria-label={t('topicsMatching')} className='flex flex-col gap-5'>
              <SectionLabel>{t('topicsSection')}</SectionLabel>
              <div className='flex flex-wrap gap-2.5'>
                {topics.map((topic) => (
                  <TagPill key={topic.slug} href={`/topic/${topic.slug}`}>
                    {topic.name}
                  </TagPill>
                ))}
              </div>
            </section>
          )}
        </div>
      )}
    </main>
  )
}
