import { notFound } from 'next/navigation'
import { Suspense } from 'react'
import type { Metadata } from 'next'
import { getAuthorByUsername } from '@/lib/queries/get-author-by-username'
import { absoluteUrl, SITE_NAME } from '@/lib/site'
import { createClient } from '@/lib/supabase/server'
import { AuthorProfileContent } from './profile-content'
import { AuthorProfileSkeleton } from './profile-skeleton'

// Author Profile fiel al frame n48PY (f12). La page resuelve SOLO la
// existencia del autor (query ligera) y responde notFound() ANTES del primer
// flush — así el HTTP status es un 404 honesto. El contenido pesado (posts,
// stats, bookmarks) se streamea dentro de <Suspense> con el skeleton de
// R13FeO como fallback (f20). El Nav y el Footer los pone el layout (main).

interface AuthorPageProps {
  params: Promise<{ username: string }>
}

export async function generateMetadata ({ params }: AuthorPageProps): Promise<Metadata> {
  const { username } = await params
  const supabase = await createClient()
  const author = await getAuthorByUsername(supabase, username)
  if (!author) return { title: { absolute: SITE_NAME } }

  const title = `${author.name} — ${SITE_NAME}`
  const description = author.bio ?? `Essays and field notes by ${author.name}.`
  const url = absoluteUrl(`/author/${author.username}`)

  return {
    title: { absolute: title },
    description,
    alternates: { canonical: url },
    openGraph: {
      type: 'profile',
      title: author.name,
      description,
      url,
      siteName: SITE_NAME,
    },
    twitter: {
      card: 'summary',
      title: author.name,
      description,
    },
  }
}

export default async function AuthorPage ({ params }: AuthorPageProps) {
  const { username } = await params
  const supabase = await createClient()
  const author = await getAuthorByUsername(supabase, username)
  if (!author) notFound()

  return (
    <Suspense fallback={<AuthorProfileSkeleton />}>
      <AuthorProfileContent author={author} />
    </Suspense>
  )
}
