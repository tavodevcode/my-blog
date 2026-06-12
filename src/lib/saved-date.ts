import { formatPostDate } from '@/lib/format-date'

// Etiquetas relativas de fecha compartidas por Your Library (f17, "Saved 2
// days ago" sobre bookmarks.created_at) y el Writer Dashboard (f18, "edited
// yesterday" sobre posts.updated_at). Núcleo único `relativeDayLabel` con la
// misma convención UTC de format-date para que el día no baile según la
// zona horaria del servidor. `now` es inyectable para tests.

const MS_PER_DAY = 24 * 60 * 60 * 1000

// Días de calendario (UTC) entre la fecha del evento y ahora.
function utcDaysBetween (eventAt: Date, now: Date): number {
  const eventDay = Date.UTC(eventAt.getUTCFullYear(), eventAt.getUTCMonth(), eventAt.getUTCDate())
  const nowDay = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate())
  return Math.round((nowDay - eventDay) / MS_PER_DAY)
}

// "today" / "yesterday" / "N days ago" / "last week" / "May 28".
export function relativeDayLabel (isoDate: string, now: Date = new Date()): string {
  const days = utcDaysBetween(new Date(isoDate), now)

  if (days <= 0) return 'today'
  if (days === 1) return 'yesterday'
  if (days <= 6) return `${days} days ago`
  if (days <= 13) return 'last week'
  return formatPostDate(isoDate)
}

export function formatSavedLabel (savedAtIso: string, now: Date = new Date()): string {
  return `Saved ${relativeDayLabel(savedAtIso, now)}`
}

// Meta de los drafts del dashboard (frame Vspox): "edited yesterday".
export function formatEditedLabel (updatedAtIso: string, now: Date = new Date()): string {
  return `edited ${relativeDayLabel(updatedAtIso, now)}`
}
