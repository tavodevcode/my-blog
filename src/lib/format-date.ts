// Fecha corta de los metadatos de post ("Jun 4"), como la muestra el diseño.
// Intl nativo (sin dependencias); UTC para que el día no baile según la
// zona horaria del servidor (published_at es timestamptz del seed).

const POST_DATE_FORMAT = new Intl.DateTimeFormat('en-US', {
  month: 'short',
  day: 'numeric',
  timeZone: 'UTC',
})

export function formatPostDate (isoDate: string): string {
  return POST_DATE_FORMAT.format(new Date(isoDate))
}
