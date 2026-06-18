import { formatPostDate } from '@/lib/format-date'
import { readingTimeMinutes, wordCount } from '@/lib/reading-time'
import { formatEditedLabel, type CardsTranslator } from '@/lib/saved-date'
import type { Locale } from '@/i18n/routing'
import type { WriterStory } from '@/lib/queries/get-writer-stories'

// Metas de fila del Writer Dashboard (frame Vspox), 100% sobre datos reales
// (decisión 4 de progress/explore_writer_dashboard.md — las views/read-through
// del frame son fake y no existen en el esquema):
//   published → "Publicada · 6 jun · 12 aplausos · 3 guardados"
//   draft     → "Borrador · editado ayer · 412 palabras · ~3 min de lectura"
//
// i18n (feature 57): el texto se arma con mensajes ICU del namespace `cards`
// (plurales reales para aplausos/guardados/palabras/lectura, y los separadores
// " · " viven en el patrón metaPublished/metaDraft). Recibe un traductor
// (`getTranslations('cards')`/`useTranslations('cards')`) y el locale para la
// fecha. Sigue siendo pura: el caller resuelve `t`/`locale`.

export function writerStoryMeta (
  story: WriterStory,
  t: CardsTranslator,
  locale: Locale,
  now: Date = new Date()
): string {
  if (story.status === 'published') {
    const claps = t('claps', { count: story.claps })
    const bookmarks = t('bookmarks', { count: story.bookmarks })
    if (story.published_at === null) {
      return t('metaPublishedNoDate', { claps, bookmarks })
    }
    return t('metaPublished', {
      date: formatPostDate(story.published_at, locale),
      claps,
      bookmarks,
    })
  }
  return t('metaDraft', {
    edited: formatEditedLabel(story.updated_at, t, locale, now),
    words: t('words', { count: wordCount(story.content) }),
    readingTime: t('readingTimeApprox', { count: readingTimeMinutes(story.content) }),
  })
}
