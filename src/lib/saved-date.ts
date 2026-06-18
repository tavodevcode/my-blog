import { formatPostDate } from '@/lib/format-date'
import type { Locale } from '@/i18n/routing'

// Etiquetas relativas de fecha compartidas por Your Library (f17, "Saved 2
// days ago" sobre bookmarks.created_at) y el Writer Dashboard (f18, "edited
// yesterday" sobre posts.updated_at). Núcleo único `relativeDayLabel` con la
// misma convención UTC de format-date para que el día no baile según la
// zona horaria del servidor. `now` es inyectable para tests.
//
// i18n (feature 57): el texto sale de mensajes ICU del namespace `cards`. Las
// funciones reciben un traductor (`useTranslations('cards')`/`getTranslations`)
// y el locale (para formatear la fecha de fallback "28 may"/"May 28"). Siguen
// siendo puras (sin contexto de React): el caller pasa `t` y `locale`.

const MS_PER_DAY = 24 * 60 * 60 * 1000

// Subconjunto de la firma de un traductor next-intl que estas utils necesitan.
export interface CardsTranslator {
  (key: string, values?: Record<string, string | number>): string
}

// Días de calendario (UTC) entre la fecha del evento y ahora.
function utcDaysBetween (eventAt: Date, now: Date): number {
  const eventDay = Date.UTC(eventAt.getUTCFullYear(), eventAt.getUTCMonth(), eventAt.getUTCDate())
  const nowDay = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate())
  return Math.round((nowDay - eventDay) / MS_PER_DAY)
}

// "hoy" / "ayer" / "hace N días" / "la semana pasada" / "28 may".
export function relativeDayLabel (
  isoDate: string,
  t: CardsTranslator,
  locale: Locale,
  now: Date = new Date()
): string {
  const days = utcDaysBetween(new Date(isoDate), now)

  if (days <= 0) return t('relativeToday')
  if (days === 1) return t('relativeYesterday')
  if (days <= 6) return t('relativeDaysAgo', { count: days })
  if (days <= 13) return t('relativeLastWeek')
  return formatPostDate(isoDate, locale)
}

export function formatSavedLabel (
  savedAtIso: string,
  t: CardsTranslator,
  locale: Locale,
  now: Date = new Date()
): string {
  return t('savedLabel', { when: relativeDayLabel(savedAtIso, t, locale, now) })
}

// Meta de los drafts del dashboard (frame Vspox): "editado ayer".
export function formatEditedLabel (
  updatedAtIso: string,
  t: CardsTranslator,
  locale: Locale,
  now: Date = new Date()
): string {
  return t('editedLabel', { when: relativeDayLabel(updatedAtIso, t, locale, now) })
}
