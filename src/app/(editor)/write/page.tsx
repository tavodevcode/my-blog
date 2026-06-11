import { readdir } from 'node:fs/promises'
import path from 'node:path'
import { redirect } from 'next/navigation'
import type { Metadata } from 'next'
import { WriteEditor } from '@/components/ui/write-editor'
import { getSessionProfile } from '@/lib/queries/get-session-profile'
import { getTopics } from '@/lib/queries/get-topics'
import { createClient } from '@/lib/supabase/server'

// Write Post (feature 10), fiel al frame Mkyd0. Ruta protegida: el
// middleware (f8) redirige a /signin sin sesión; el redirect de aquí es el
// cinturón por si la página se alcanza sin pasar por él.

export const metadata: Metadata = {
  title: 'Write a story — gusblog',
}

// Las covers son las ilustraciones generadas del repo (no hay backend de
// upload, ver progress/explore_write_post.md): se listan en el server.
const IMAGES_DIR = path.join(process.cwd(), 'public', 'images')

export default async function WritePage () {
  const supabase = await createClient()
  const profile = await getSessionProfile(supabase)
  if (profile === null) redirect('/signin')

  const [topics, imageFiles] = await Promise.all([
    getTopics(supabase),
    readdir(IMAGES_DIR),
  ])
  const coverOptions = imageFiles
    .filter((file) => file.startsWith('generated-') && file.endsWith('.png'))
    .sort()
    .map((file) => `/images/${file}`)

  return (
    <main>
      <WriteEditor
        user={{ name: profile.name, avatarUrl: profile.avatar_url }}
        topics={topics}
        coverOptions={coverOptions}
      />
    </main>
  )
}
