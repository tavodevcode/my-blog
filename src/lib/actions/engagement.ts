'use server'

import { getLocale, getTranslations } from 'next-intl/server'
import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'

import { localizedPath } from '@/i18n/server-redirect'
import { applyClap, toggleBookmarkRow } from '@/lib/actions/engagement-core'
import { createClient } from '@/lib/supabase/server'

// Server Actions de claps y bookmarks (feature 11). Finas a propósito:
// resuelven la sesión (anónimo → /signin, criterio de acceptance), delegan
// en engagement-core (testeado por integración) y devuelven resultados
// tipados que los botones muestran sin pantalla rota (patrón f8/f10).
//
// i18n (feature 57): el mensaje de error visible sale de `errors.engagement`
// vía getTranslations (locale del request).

export type ClapResult =
  | { ok: true, totalClaps: number, userClaps: number }
  | { ok: false, error: string }

export type BookmarkResult =
  | { ok: true, bookmarked: boolean }
  | { ok: false, error: string }

export async function clapPost (postId: string): Promise<ClapResult> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (user === null) redirect(localizedPath(await getLocale(), '/signin'))

  try {
    const totals = await applyClap(supabase, postId, user.id)
    // El reader y el feed leen de la DB por request; revalidamos por si la
    // ruta termina cacheada en producción (mismo criterio que publishPost).
    revalidatePath('/', 'layout')
    return { ok: true, ...totals }
  } catch {
    const t = await getTranslations('errors.engagement')
    return { ok: false, error: t('clapFailed') }
  }
}

export async function toggleBookmark (postId: string): Promise<BookmarkResult> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (user === null) redirect(localizedPath(await getLocale(), '/signin'))

  try {
    const bookmarked = await toggleBookmarkRow(supabase, postId, user.id)
    revalidatePath('/', 'layout')
    return { ok: true, bookmarked }
  } catch {
    const t = await getTranslations('errors.engagement')
    return { ok: false, error: t('bookmarkFailed') }
  }
}
