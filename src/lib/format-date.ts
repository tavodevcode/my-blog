// Fecha corta de los metadatos de post. Las cards del feed muestran "Jun 4"
// (sin año); el byline del Article Reader (frame b7LwnQ) la muestra con año:
// "Jun 8, 2026" — misma util parametrizada, no dos copias.
// Intl nativo (sin dependencias); UTC para que el día no baile según la
// zona horaria del servidor (published_at es timestamptz del seed).

const POST_DATE_FORMAT = new Intl.DateTimeFormat('en-US', {
  month: 'short',
  day: 'numeric',
  timeZone: 'UTC',
})

const POST_DATE_WITH_YEAR_FORMAT = new Intl.DateTimeFormat('en-US', {
  month: 'short',
  day: 'numeric',
  year: 'numeric',
  timeZone: 'UTC',
})

export interface FormatPostDateOptions {
  /** Incluye el año ("Jun 8, 2026"), como el byline del Article Reader. */
  withYear?: boolean
}

export function formatPostDate (
  isoDate: string,
  { withYear = false }: FormatPostDateOptions = {}
): string {
  const format = withYear ? POST_DATE_WITH_YEAR_FORMAT : POST_DATE_FORMAT
  return format.format(new Date(isoDate))
}
