// Escape de texto para interpolar de forma segura dentro de un documento XML
// (p. ej. el feed RSS de /feed.xml). Sin esto, un título o excerpt con `&`,
// `<`, `>`, `"` o `'` rompería el XML y dejaría el feed inválido. No hay
// dependencia de XML en el repo, así que se escapa a mano. El orden importa:
// `&` va primero para no re-escapar las entidades que generan los demás.
const XML_ESCAPES: ReadonlyArray<[RegExp, string]> = [
  [/&/g, '&amp;'],
  [/</g, '&lt;'],
  [/>/g, '&gt;'],
  [/"/g, '&quot;'],
  [/'/g, '&apos;'],
]

export function escapeXml (value: string): string {
  return XML_ESCAPES.reduce(
    (acc, [pattern, replacement]) => acc.replace(pattern, replacement),
    value
  )
}
