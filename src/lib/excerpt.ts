// Excerpt derivado del cuerpo de un post (feature 10): el editor de /write
// no tiene campo de excerpt en el diseño (Mkyd0), pero el feed y el seed sí
// lo usan, así que se deriva del primer párrafo al guardar/publicar.
//
// Desde la f39 el cuerpo es markdown (la toolbar inserta **negrita**, citas,
// listas, links, código…). El excerpt es texto plano (feed cards, <meta>
// description), así que aquí se LIMPIA la sintaxis markdown antes de truncar:
// nadie quiere leer "## **Mi** _post_" en una card. El seed es texto plano y
// pasa intacto.

const MAX_EXCERPT_LENGTH = 180

// Quita la sintaxis markdown más común dejando solo el texto visible. Es una
// limpieza superficial (no un parser): suficiente para una sola línea de
// excerpt. El orden importa — primero imágenes/links (que llevan corchetes),
// luego énfasis, luego marcadores de inicio de línea.
function stripMarkdown (text: string): string {
  return text
    // Imágenes ![alt](url) → alt (o nada si no hay alt).
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, '$1')
    // Links [txt](url) → txt.
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    // Código inline `code` → code.
    .replace(/`([^`]*)`/g, '$1')
    // Negrita/cursiva **x** __x__ *x* _x_ → x (los pares dobles primero).
    .replace(/(\*\*|__)(.*?)\1/g, '$2')
    .replace(/(\*|_)(.*?)\1/g, '$2')
    // Encabezados al inicio: '# ', '## '… → quitar marcador.
    .replace(/^#{1,6}\s+/, '')
    // Cita al inicio: '> ' → quitar.
    .replace(/^>\s+/, '')
    // Viñeta/lista al inicio: '- ', '* ', '+ ', '1. ' → quitar.
    .replace(/^(?:[-*+]|\d+\.)\s+/, '')
    .trim()
}

export function deriveExcerpt (content: string): string | null {
  const firstParagraph = content
    .split(/\n\s*\n/)
    .map((paragraph) => stripMarkdown(paragraph.replace(/\s+/g, ' ').trim()))
    .find((paragraph) => paragraph !== '')

  if (firstParagraph === undefined) return null
  if (firstParagraph.length <= MAX_EXCERPT_LENGTH) return firstParagraph

  // Truncado en límite de palabra para no cortar a mitad de término.
  const cut = firstParagraph.slice(0, MAX_EXCERPT_LENGTH)
  const lastSpace = cut.lastIndexOf(' ')
  return `${cut.slice(0, lastSpace > 0 ? lastSpace : MAX_EXCERPT_LENGTH).trimEnd()}…`
}
