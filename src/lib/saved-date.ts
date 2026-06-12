import { formatPostDate } from '@/lib/format-date'

// Meta de las cards de Your Library (frame N5LvLh): "Saved 2 days ago" /
// "Saved last week" / "Saved May 28". Util pura sobre bookmarks.created_at,
// con la misma convención UTC de format-date para que el día no baile según
// la zona horaria del servidor. `now` es inyectable para tests.

const MS_PER_DAY = 24 * 60 * 60 * 1000

// Días de calendario (UTC) entre la fecha del bookmark y ahora.
function utcDaysBetween (savedAt: Date, now: Date): number {
  const savedDay = Date.UTC(savedAt.getUTCFullYear(), savedAt.getUTCMonth(), savedAt.getUTCDate())
  const nowDay = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate())
  return Math.round((nowDay - savedDay) / MS_PER_DAY)
}

export function formatSavedLabel (savedAtIso: string, now: Date = new Date()): string {
  const days = utcDaysBetween(new Date(savedAtIso), now)

  if (days <= 0) return 'Saved today'
  if (days === 1) return 'Saved yesterday'
  if (days <= 6) return `Saved ${days} days ago`
  if (days <= 13) return 'Saved last week'
  return `Saved ${formatPostDate(savedAtIso)}`
}
