# Impl — feature 39 `editor_rich_text_markdown`

> NOTA: el implementer murió por errores 500 transitorios del servidor antes de
> escribir este informe. Lo reconstruye el **leader** a partir del código ya
> committeado (`24b1292`) y verificado con `./init.sh` verde. El gate del
> reviewer queda pendiente.

## Qué se hizo

### Toolbar funcional (inserción markdown)
- `src/lib/editor/markdown-insert.ts` *(nuevo)* — helper PURO testeable: `applyCommand(command, value, start, end)`
  + `wrapSelection` / `prefixLines` / `wrapCodeBlock` / `insertLink` / `insertImage`. Tipo `MarkdownCommand`:
  `bold|italic|codeInline|quote|list|link|image|codeBlock`. Devuelve `{ value, selectionStart, selectionEnd }`
  sin tocar el DOM.
- `src/components/ui/editor-toolbar.tsx` y `mobile-editor-toolbar.tsx` — ya NO son `aria-hidden`; reciben
  `onCommand(command)` y cada icono es `<button type="button">` con `aria-label`.
- `src/components/ui/write-editor.tsx` — `bodyRef` en el `<textarea name="body">`; `handleCommand` lee
  `selectionStart/End`, llama `applyCommand`, `setBody(result.value)` y restaura foco+selección en un
  `useLayoutEffect` (vía `pendingSelectionRef` + `setSelectionRange`). Pasa `onCommand={handleCommand}` a
  ambas toolbars (líneas 189 y 312).

### Render markdown seguro
- `src/components/ui/markdown-content.tsx` *(nuevo)* — `<MarkdownContent content className>` con
  `react-markdown` + `remark-gfm`, **sin `rehype-raw`** → un `<script>` en el contenido queda como TEXTO,
  nunca como nodo ejecutable (sin XSS, sin sanitizador aparte). Mapeo de `p/h/blockquote/ul/ol/li/a/code/pre/img/strong/em/hr`
  a la tipografía del Article Body (Playfair/Inter, tokens). `img` usa `<img loading="lazy">` (no `next/image`,
  porque el markdown puede traer URLs externas arbitrarias). Links externos con `target=_blank` + `rel`.
- `src/components/ui/post-article.tsx` — usa `<MarkdownContent content={post.content} />` en vez del split por
  `\n\n`. Los posts del seed (texto plano) degradan a párrafos → se renderizan igual.

### Excerpt y deps
- `src/lib/excerpt.ts` — `deriveExcerpt` limpia la sintaxis markdown (encabezados, énfasis, citas, listas,
  `[txt](url)`→txt, imágenes, backticks) para que cards y `<meta description>` salgan en texto plano.
- `package.json` — deps nuevas `react-markdown ^10` + `remark-gfm ^4` (justificación en `progress/current.md`).

### Decisión Underline → Inline code
Markdown no tiene subrayado y sin `rehype-raw` un `<u>` quedaría como texto literal. El icono Underline
decorativo del frame se sustituye por "Inline code" (1 icono de desviación respecto al pill decorativo).

## Verificación
- `./init.sh` **verde**: lint, typecheck, cero hex fuera de globals.css, **125 files / 700 unit tests**
  (≈+40 vs 660). Tests nuevos: `markdown-insert.test.ts`, `markdown-content.test.tsx` (incluye que un
  `<script>` no genera nodo ejecutable), excerpt con markdown; toolbars actualizadas para `onCommand`.
- **PENDIENTE de confirmar por el reviewer:** `./init.sh --full` (`--workers=2`) y el E2E del flujo de
  formato (escribir → aplicar bold/quote/list/link → publicar → render en `/post/[slug]`).
