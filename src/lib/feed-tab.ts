// Tabs del feed del home (frame ogQAa, f49). Funcionales vía searchParam
// ?feed=latest|popular|following — server-rendered, mismo molde que las tabs
// del dashboard (?tab=, writer-stats.ts). "Latest" es el default (sin param).
// La pestaña "Audio" del frame se elimina: no hay modelo de audio en el esquema.
export type FeedTab = 'latest' | 'popular' | 'following'

export function parseFeedTab (raw: string | string[] | undefined): FeedTab {
  const value = Array.isArray(raw) ? raw[0] : raw
  if (value === 'popular') return 'popular'
  if (value === 'following') return 'following'
  return 'latest'
}
