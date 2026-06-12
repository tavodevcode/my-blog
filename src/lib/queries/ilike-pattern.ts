// La gramática de .or() de PostgREST reserva coma, paréntesis, comillas y
// backslash: se sustituyen por espacios para que un input arbitrario del
// usuario nunca rompa el filtro (degrada la búsqueda, no la seguridad:
// PostgREST parametriza los valores). Compartido por searchPosts,
// searchAuthors y searchTopics (f14) — un solo sanitizador, no tres copias.
export function toIlikePattern (raw: string): string | null {
  const term = raw.replace(/[,()"\\]/g, ' ').replace(/\s+/g, ' ').trim()
  if (!term) return null
  return `%${term}%`
}
