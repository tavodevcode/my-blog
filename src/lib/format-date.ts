// Fecha corta de los metadatos de post. Las cards del feed muestran "Jun 4"
// (en) / "4 jun" (es) sin año; el byline del Article Reader (frame b7LwnQ) la
// muestra con año: "Jun 8, 2026" / "8 jun 2026" — misma util parametrizada, no
// dos copias.
// Intl nativo (sin dependencias); UTC para que el día no baile según la
// zona horaria del servidor (published_at es timestamptz del seed).
//
// i18n (feature 57): el locale deja de estar hardcodeado ('en-US'). Lo pasa
// quien llama (useLocale()/getLocale() de next-intl). Los formatters se cachean
// por (locale, formato) para no reconstruir un Intl.DateTimeFormat por render.

import type { Locale } from '@/i18n/routing'

type DateFormatKind = 'short' | 'shortWithYear' | 'monthYear'

const FORMAT_OPTIONS: Record<DateFormatKind, Intl.DateTimeFormatOptions> = {
  short: { month: 'short', day: 'numeric', timeZone: 'UTC' },
  shortWithYear: { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' },
  monthYear: { month: 'long', year: 'numeric', timeZone: 'UTC' },
}

const formatterCache = new Map<string, Intl.DateTimeFormat>()

function getFormatter (locale: Locale, kind: DateFormatKind): Intl.DateTimeFormat {
  const key = `${locale}:${kind}`
  let formatter = formatterCache.get(key)
  if (formatter === undefined) {
    formatter = new Intl.DateTimeFormat(locale, FORMAT_OPTIONS[kind])
    formatterCache.set(key, formatter)
  }
  return formatter
}

// "Joined March 2024" / "Se unió en marzo de 2024" del About Card del Author
// Profile (frame n48PY): mes completo + año, sobre profiles.created_at.
export function formatMonthYear (isoDate: string, locale: Locale): string {
  return getFormatter(locale, 'monthYear').format(new Date(isoDate))
}

export interface FormatPostDateOptions {
  /** Incluye el año ("Jun 8, 2026"), como el byline del Article Reader. */
  withYear?: boolean
}

export function formatPostDate (
  isoDate: string,
  locale: Locale,
  { withYear = false }: FormatPostDateOptions = {}
): string {
  const kind = withYear ? 'shortWithYear' : 'short'
  return getFormatter(locale, kind).format(new Date(isoDate))
}
