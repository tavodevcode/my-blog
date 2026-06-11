// Excerpt derivado del cuerpo de un post (feature 10): el editor de /write
// no tiene campo de excerpt en el diseño (Mkyd0), pero el feed y el seed sí
// lo usan, así que se deriva del primer párrafo al guardar/publicar.

const MAX_EXCERPT_LENGTH = 180

export function deriveExcerpt (content: string): string | null {
  const firstParagraph = content
    .split(/\n\s*\n/)
    .map((paragraph) => paragraph.replace(/\s+/g, ' ').trim())
    .find((paragraph) => paragraph !== '')

  if (firstParagraph === undefined) return null
  if (firstParagraph.length <= MAX_EXCERPT_LENGTH) return firstParagraph

  // Truncado en límite de palabra para no cortar a mitad de término.
  const cut = firstParagraph.slice(0, MAX_EXCERPT_LENGTH)
  const lastSpace = cut.lastIndexOf(' ')
  return `${cut.slice(0, lastSpace > 0 ? lastSpace : MAX_EXCERPT_LENGTH).trimEnd()}…`
}
