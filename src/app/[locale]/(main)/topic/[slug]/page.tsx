import { notFound } from 'next/navigation'
import { Suspense } from 'react'
import type { Metadata } from 'next'
import { getPathname } from '@/i18n/navigation'
import { getTopicBySlug } from '@/lib/queries/get-topic-by-slug'
import { localizedAlternates } from '@/lib/seo/alternates'
import { absoluteUrl, SITE_NAME } from '@/lib/site'
import { createClient } from '@/lib/supabase/server'
import { TopicContent } from './topic-content'
import { TopicSkeleton } from './topic-skeleton'

// Topic Page fiel al frame G1iXn (f13). La page resuelve SOLO la existencia
// del topic (getTopicBySlug, query ligera) y responde notFound() ANTES del
// primer flush — así el HTTP status es un 404 honesto. El contenido pesado
// (posts + claps + bookmarks) se streamea dentro de <Suspense> con el
// skeleton de R13FeO como fallback (f20). El Nav (Topics activo por la ruta
// /topic/*) y el Footer los pone el layout del grupo (main) (f3).

interface TopicPageProps {
  params: Promise<{ slug: string, locale: string }>
}

export async function generateMetadata ({ params }: TopicPageProps): Promise<Metadata> {
  const { slug, locale } = await params
  const supabase = await createClient()
  const topic = await getTopicBySlug(supabase, slug)
  if (!topic) return { title: { absolute: SITE_NAME } }

  const title = `${topic.name} — ${SITE_NAME}`
  const description = topic.description ?? `Stories filed under ${topic.name}.`
  // canonical localizado (/es/topic/...) + hreflang es/en, igual que post/[slug]
  // y el home — via el helper localizedAlternates (feature 57).
  const href = `/topic/${topic.slug}`
  const url = absoluteUrl(getPathname({ locale, href }))

  return {
    title: { absolute: title },
    description,
    alternates: localizedAlternates(locale, href),
    openGraph: {
      type: 'website',
      title: topic.name,
      description,
      url,
      siteName: SITE_NAME,
    },
    twitter: {
      card: 'summary',
      title: topic.name,
      description,
    },
  }
}

export default async function TopicPage ({ params }: TopicPageProps) {
  const { slug } = await params
  const supabase = await createClient()
  const topic = await getTopicBySlug(supabase, slug)
  if (!topic) notFound()

  return (
    <Suspense fallback={<TopicSkeleton />}>
      <TopicContent slug={topic.slug} />
    </Suspense>
  )
}
