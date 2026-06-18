'use server'

import { getLocale, getTranslations } from 'next-intl/server'
import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'

import { localizedPath } from '@/i18n/server-redirect'
import { followAuthor, unfollowAuthor } from '@/lib/actions/follow-core'
import { createClient } from '@/lib/supabase/server'

// Server Actions del sistema de follows (feature 48). Finas a propósito (patrón
// f11/engagement.ts): resuelven la sesión (anónimo → /signin, criterio de
// acceptance), prohíben el auto-follow, delegan en follow-core (testeado por
// integración) y devuelven un resultado tipado que el botón muestra sin pantalla
// rota. revalidatePath del perfil del autor para que el conteo de followers SSR
// se refresque.

export type FollowResult =
  | { ok: true, following: boolean }
  | { ok: false, error: string }

// authorUsername: para revalidar /author/[username] (el conteo de followers del
// header se renderiza en server). authorId: la fila follows apunta por id.
export async function followAuthorAction (
  authorId: string,
  authorUsername: string
): Promise<FollowResult> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (user === null) redirect(localizedPath(await getLocale(), '/signin'))

  // No te sigues a ti mismo (el botón no se muestra en el perfil propio, pero la
  // action lo rechaza igualmente; el CHECK follows_no_self es la barrera dura).
  if (user.id === authorId) {
    const t = await getTranslations('errors.follow')
    return { ok: false, error: t('selfFollow') }
  }

  try {
    const following = await followAuthor(supabase, user.id, authorId)
    revalidatePath(`/author/${authorUsername}`)
    return { ok: true, following }
  } catch {
    const t = await getTranslations('errors.follow')
    return { ok: false, error: t('followFailed') }
  }
}

export async function unfollowAuthorAction (
  authorId: string,
  authorUsername: string
): Promise<FollowResult> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (user === null) redirect(localizedPath(await getLocale(), '/signin'))

  try {
    const following = await unfollowAuthor(supabase, user.id, authorId)
    revalidatePath(`/author/${authorUsername}`)
    return { ok: true, following }
  } catch {
    const t = await getTranslations('errors.follow')
    return { ok: false, error: t('unfollowFailed') }
  }
}
