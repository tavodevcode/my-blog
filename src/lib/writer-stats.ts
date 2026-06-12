import type { WriterStory } from '@/lib/queries/get-writer-stories'

// Derivados puros del Writer Dashboard (f18) sobre la lista única de
// getWriterStories: stats agregadas para las cards/tabs y el filtro+orden
// de cada tab. Sin queries propias: una sola fuente de datos garantiza que
// stats, counts de tabs y filas sean consistentes entre sí.

export interface WriterStats {
  /** Posts published del autor. */
  published: number
  /** Drafts en curso. */
  drafts: number
  /** Claps recibidos: suma real sobre todos sus posts. */
  claps: number
  /** Stories distintas con al menos un clap ("across N stories"). */
  clappedStories: number
  /** Bookmarks recibidos: count real sobre todos sus posts. */
  bookmarks: number
  /** Stories distintas con al menos un bookmark. */
  bookmarkedStories: number
}

export function computeWriterStats (stories: WriterStory[]): WriterStats {
  return {
    published: stories.filter((story) => story.status === 'published').length,
    drafts: stories.filter((story) => story.status === 'draft').length,
    claps: stories.reduce((sum, story) => sum + story.claps, 0),
    clappedStories: stories.filter((story) => story.claps > 0).length,
    bookmarks: stories.reduce((sum, story) => sum + story.bookmarks, 0),
    bookmarkedStories: stories.filter((story) => story.bookmarks > 0).length,
  }
}

// Tabs reales del dashboard (?tab=). "Archived" no existe en el esquema
// (post_status = draft|published): queda presentacional en la UI.
export type DashboardTab = 'published' | 'drafts'

export function parseDashboardTab (raw: string | string[] | undefined): DashboardTab {
  const value = Array.isArray(raw) ? raw[0] : raw
  return value === 'drafts' ? 'drafts' : 'published'
}

// Published del más reciente publicado; drafts del último editado (el orden
// del frame: la lista respira por actividad, no por creación).
export function storiesForTab (stories: WriterStory[], tab: DashboardTab): WriterStory[] {
  if (tab === 'drafts') {
    return stories
      .filter((story) => story.status === 'draft')
      .toSorted((a, b) => b.updated_at.localeCompare(a.updated_at))
  }
  return stories
    .filter((story) => story.status === 'published')
    .toSorted((a, b) => (b.published_at ?? '').localeCompare(a.published_at ?? ''))
}
