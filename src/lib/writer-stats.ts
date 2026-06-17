import type { WriterStory } from '@/lib/queries/get-writer-stories'

// Derivados puros del Writer Dashboard (f18) sobre la lista única de
// getWriterStories: stats agregadas para las cards/tabs y el filtro+orden
// de cada tab. Sin queries propias: una sola fuente de datos garantiza que
// stats, counts de tabs y filas sean consistentes entre sí.

export interface WriterStats {
  /** Posts published del autor (NO archivados). */
  published: number
  /** Drafts en curso (NO archivados). */
  drafts: number
  /** Stories archivadas (f46): published o draft con archived_at no-NULL. */
  archived: number
  /** Claps recibidos: suma real sobre sus posts NO archivados. */
  claps: number
  /** Stories distintas (no archivadas) con al menos un clap ("across N stories"). */
  clappedStories: number
  /** Bookmarks recibidos: count real sobre sus posts NO archivados. */
  bookmarks: number
  /** Stories distintas (no archivadas) con al menos un bookmark. */
  bookmarkedStories: number
}

// Un post archivado (f46) sale de Published/Drafts (queda solo en Archived) y NO
// suma a las stats públicas (claps/bookmarks recibidos), igual que se excluye de
// los listados: las stats del dashboard reflejan lo que el público puede ver.
function isActive (story: WriterStory): boolean {
  return story.archived_at === null
}

export function computeWriterStats (stories: WriterStory[]): WriterStats {
  const active = stories.filter(isActive)
  return {
    published: active.filter((story) => story.status === 'published').length,
    drafts: active.filter((story) => story.status === 'draft').length,
    archived: stories.filter((story) => !isActive(story)).length,
    claps: active.reduce((sum, story) => sum + story.claps, 0),
    clappedStories: active.filter((story) => story.claps > 0).length,
    bookmarks: active.reduce((sum, story) => sum + story.bookmarks, 0),
    bookmarkedStories: active.filter((story) => story.bookmarks > 0).length,
  }
}

// Tabs reales del dashboard (?tab=). Desde la f46, "Archived" es un tab real:
// el dueño ve ahí sus posts archivados (published o draft con archived_at).
export type DashboardTab = 'published' | 'drafts' | 'archived'

export function parseDashboardTab (raw: string | string[] | undefined): DashboardTab {
  const value = Array.isArray(raw) ? raw[0] : raw
  if (value === 'drafts') return 'drafts'
  if (value === 'archived') return 'archived'
  return 'published'
}

// Published del más reciente publicado; drafts del último editado (el orden del
// frame: la lista respira por actividad, no por creación). Archived (f46): todo
// lo archivado, del archivado más reciente al más antiguo. Published/Drafts
// EXCLUYEN archivados (solo en el tab Archived); Archived los incluye sin
// importar su status original.
export function storiesForTab (stories: WriterStory[], tab: DashboardTab): WriterStory[] {
  if (tab === 'archived') {
    return stories
      .filter((story) => story.archived_at !== null)
      .toSorted((a, b) => (b.archived_at ?? '').localeCompare(a.archived_at ?? ''))
  }
  if (tab === 'drafts') {
    return stories
      .filter((story) => isActive(story) && story.status === 'draft')
      .toSorted((a, b) => b.updated_at.localeCompare(a.updated_at))
  }
  return stories
    .filter((story) => isActive(story) && story.status === 'published')
    .toSorted((a, b) => (b.published_at ?? '').localeCompare(a.published_at ?? ''))
}
