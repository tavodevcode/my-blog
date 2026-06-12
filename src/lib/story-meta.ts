import { formatPostDate } from '@/lib/format-date'
import { readingTimeMinutes, wordCount } from '@/lib/reading-time'
import { formatEditedLabel } from '@/lib/saved-date'
import type { WriterStory } from '@/lib/queries/get-writer-stories'

// Metas de fila del Writer Dashboard (frame Vspox), 100% sobre datos reales
// (decisión 4 de progress/explore_writer_dashboard.md — las views/read-through
// del frame son fake y no existen en el esquema):
//   published → "Published · Jun 6 · 12 claps · 3 bookmarks"
//   draft     → "Draft · edited yesterday · 412 words · ~3 min read"

function pluralize (count: number, singular: string): string {
  return `${count} ${count === 1 ? singular : `${singular}s`}`
}

export function writerStoryMeta (story: WriterStory, now: Date = new Date()): string {
  if (story.status === 'published') {
    const date = story.published_at === null ? '' : ` · ${formatPostDate(story.published_at)}`
    return `Published${date} · ${pluralize(story.claps, 'clap')} · ${pluralize(story.bookmarks, 'bookmark')}`
  }
  return [
    'Draft',
    formatEditedLabel(story.updated_at, now),
    pluralize(wordCount(story.content), 'word'),
    `~${readingTimeMinutes(story.content)} min read`,
  ].join(' · ')
}
