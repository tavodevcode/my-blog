// Tiempo de lectura estimado de un post a partir de su `content`.
// No hay campo en la DB: se calcula con una velocidad media de lectura de
// 220 wpm (dentro del rango habitual 200-230). Util pura compartida por las
// cards del feed (f6) y el Article Reader (f7).

const WORDS_PER_MINUTE = 220

// Palabras del cuerpo (whitespace-separated). También la usan el sidebar
// del editor (f10) y la meta de drafts del dashboard (f18): "412 words".
export function wordCount (content: string): number {
  return content.split(/\s+/).filter(Boolean).length
}

export function readingTimeMinutes (content: string): number {
  return Math.max(1, Math.round(wordCount(content) / WORDS_PER_MINUTE))
}

// La etiqueta ("6 min read" / "6 min de lectura") ya NO vive aquí (i18n, f57):
// es un mensaje ICU plural (`cards.readingTime`) que los componentes resuelven
// con useTranslations/getTranslations pasando { count: readingTimeMinutes(...) }.
