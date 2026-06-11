// Tiempo de lectura estimado de un post a partir de su `content`.
// No hay campo en la DB: se calcula con una velocidad media de lectura de
// 220 wpm (dentro del rango habitual 200-230). Util pura compartida por las
// cards del feed (f6) y el Article Reader (f7).

const WORDS_PER_MINUTE = 220

export function readingTimeMinutes (content: string): number {
  const words = content.split(/\s+/).filter(Boolean).length
  return Math.max(1, Math.round(words / WORDS_PER_MINUTE))
}

// Etiqueta tal cual la muestra el diseño: "6 min read".
export function readingTimeLabel (content: string): string {
  return `${readingTimeMinutes(content)} min read`
}
