// Helpers puros de inserción de markdown sobre el textarea del cuerpo del
// editor /write (feature 39). Operan sobre (value, start, end) y devuelven el
// nuevo value + la selección resultante, sin tocar el DOM: el componente
// controlado aplica el resultado con setBody y restaura la selección.
//
// La toolbar (desktop + mobile) traduce cada botón a un MarkdownCommand y el
// editor llama a applyCommand. Mantener esto puro hace el comportamiento
// testeable sin renderizar nada.

export interface InsertResult {
  value: string
  selectionStart: number
  selectionEnd: number
}

export type MarkdownCommand =
  | 'bold'
  | 'italic'
  | 'codeInline'
  | 'quote'
  | 'list'
  | 'link'
  | 'image'
  | 'codeBlock'

// Envuelve la selección entre `before`/`after`. Sin selección, inserta los
// marcadores y deja el caret entre ellos (listo para escribir el texto).
export function wrapSelection (
  value: string,
  start: number,
  end: number,
  before: string,
  after: string
): InsertResult {
  const selected = value.slice(start, end)
  const next = value.slice(0, start) + before + selected + after + value.slice(end)
  if (selected === '') {
    const caret = start + before.length
    return { value: next, selectionStart: caret, selectionEnd: caret }
  }
  return {
    value: next,
    selectionStart: start + before.length,
    selectionEnd: start + before.length + selected.length,
  }
}

// Prefija cada línea tocada por la selección con `prefix` (listas, citas).
// Expande la selección al inicio de la primera línea para que el prefijo caiga
// al comienzo de la línea aunque el caret esté a media línea. La selección
// resultante cubre el bloque prefijado completo.
export function prefixLines (
  value: string,
  start: number,
  end: number,
  prefix: string
): InsertResult {
  const lineStart = value.lastIndexOf('\n', start - 1) + 1
  const block = value.slice(lineStart, end)
  const prefixed = block
    .split('\n')
    .map((line) => prefix + line)
    .join('\n')
  const next = value.slice(0, lineStart) + prefixed + value.slice(end)
  return {
    value: next,
    selectionStart: lineStart,
    selectionEnd: lineStart + prefixed.length,
  }
}

// Envuelve la selección en un bloque de código triple-backtick en líneas
// propias. Garantiza una línea en blanco lógica: el ``` abre y cierra en su
// propia línea, con el contenido (o un caret vacío) en medio.
export function wrapCodeBlock (
  value: string,
  start: number,
  end: number
): InsertResult {
  const selected = value.slice(start, end)
  const before = start > 0 && value[start - 1] !== '\n' ? '\n```\n' : '```\n'
  const after = end < value.length && value[end] !== '\n' ? '\n```\n' : '\n```'
  const next = value.slice(0, start) + before + selected + after + value.slice(end)
  const innerStart = start + before.length
  if (selected === '') {
    return { value: next, selectionStart: innerStart, selectionEnd: innerStart }
  }
  return {
    value: next,
    selectionStart: innerStart,
    selectionEnd: innerStart + selected.length,
  }
}

// Inserta un link markdown usando la selección como texto visible. Sin
// selección, deja un placeholder seleccionable. El destino queda como `url`
// (placeholder), seleccionado para que el usuario lo reemplace al instante.
export function insertLink (value: string, start: number, end: number): InsertResult {
  const selected = value.slice(start, end)
  const text = selected === '' ? 'link text' : selected
  const next = `${value.slice(0, start)}[${text}](url)${value.slice(end)}`
  // Selecciona el placeholder 'url' para que el siguiente tecleo lo sustituya.
  const urlStart = start + `[${text}](`.length
  return { value: next, selectionStart: urlStart, selectionEnd: urlStart + 'url'.length }
}

// Inserta una imagen markdown. La selección (si existe) se usa como alt.
export function insertImage (value: string, start: number, end: number): InsertResult {
  const selected = value.slice(start, end)
  const alt = selected === '' ? 'alt text' : selected
  const next = `${value.slice(0, start)}![${alt}](url)${value.slice(end)}`
  const urlStart = start + `![${alt}](`.length
  return { value: next, selectionStart: urlStart, selectionEnd: urlStart + 'url'.length }
}

// Traduce un MarkdownCommand al helper que le corresponde. Punto único que
// usan tanto la toolbar desktop como la mobile.
export function applyCommand (
  command: MarkdownCommand,
  value: string,
  start: number,
  end: number
): InsertResult {
  switch (command) {
    case 'bold':
      return wrapSelection(value, start, end, '**', '**')
    case 'italic':
      return wrapSelection(value, start, end, '*', '*')
    case 'codeInline':
      return wrapSelection(value, start, end, '`', '`')
    case 'quote':
      return prefixLines(value, start, end, '> ')
    case 'list':
      return prefixLines(value, start, end, '- ')
    case 'link':
      return insertLink(value, start, end)
    case 'image':
      return insertImage(value, start, end)
    case 'codeBlock':
      return wrapCodeBlock(value, start, end)
  }
}
