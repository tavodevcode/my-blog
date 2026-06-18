import { readdir } from 'node:fs/promises'
import path from 'node:path'
import { getLocale } from 'next-intl/server'
import { notFound, redirect } from 'next/navigation'
import type { Metadata } from 'next'
import { localizedPath } from '@/i18n/server-redirect'
import { WriteEditor } from '@/components/ui/write-editor'
import type { WriteEditorInitialDraft } from '@/components/ui/write-editor'
import { getDraftForEdit } from '@/lib/queries/get-draft-for-edit'
import { getSessionProfile } from '@/lib/queries/get-session-profile'
import { getTopics } from '@/lib/queries/get-topics'
import { createClient } from '@/lib/supabase/server'

// Write Post (feature 10), fiel al frame Mkyd0. Ruta protegida: el
// middleware (f8) redirige a /signin sin sesión; el redirect de aquí es el
// cinturón por si la página se alcanza sin pasar por él.
// Con ?draft=<id> (f18, "Edit draft" del dashboard) precarga un draft
// PROPIO; cualquier otro id (ajeno, published, inexistente) es notFound().

export const metadata: Metadata = {
  title: 'Write a story — gusblog',
}

// Las covers son las ilustraciones generadas del repo (no hay backend de
// upload, ver progress/explore_write_post.md): se listan en el server.
const IMAGES_DIR = path.join(process.cwd(), 'public', 'images')

interface WritePageProps {
  searchParams: Promise<{ draft?: string | string[] }>
}

export default async function WritePage ({ searchParams }: WritePageProps) {
  const supabase = await createClient()
  const profile = await getSessionProfile(supabase)
  if (profile === null) redirect(localizedPath(await getLocale(), '/signin'))

  const [topics, imageFiles] = await Promise.all([
    getTopics(supabase),
    readdir(IMAGES_DIR),
  ])
  const coverOptions = imageFiles
    .filter((file) => file.startsWith('generated-') && file.endsWith('.png'))
    .sort()
    .map((file) => `/images/${file}`)

  const { draft } = await searchParams
  const draftId = Array.isArray(draft) ? draft[0] : draft
  let initialDraft: WriteEditorInitialDraft | undefined
  if (draftId !== undefined && draftId !== '') {
    const row = await getDraftForEdit(supabase, draftId)
    if (row === null) notFound()
    initialDraft = {
      id: row.id,
      title: row.title,
      body: row.content,
      cover: row.cover_image,
      topics: row.topics,
      visibility: row.visibility,
    }
  }

  return (
    <main id='main' tabIndex={-1}>
      <WriteEditor
        user={{ name: profile.name, avatarUrl: profile.avatar_url }}
        userId={profile.id}
        topics={topics}
        coverOptions={coverOptions}
        initialDraft={initialDraft}
      />
    </main>
  )
}
