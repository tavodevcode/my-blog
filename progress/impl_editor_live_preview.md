# Impl — Feature 44 `editor_live_preview` (modo Write/Preview en `/write`)

> Estado: implementada, `in_progress` (el reviewer/cierre la marca `done`).
> Una sola feature. NO se tocó nada de la 45 (el `<input datetime-local>` de la
> f41 sigue intacto).

## Qué se construyó

Un control de modo **Write | Preview** en el editor `/write`. En **Write** se
edita markdown (igual que antes); en **Preview** se ve el artículo tal como se
publicará, con el MISMO render seguro del reader (`MarkdownContent`, f39) y la
tipografía del Article (Playfair/Inter, tokens), de modo que coincide con
`/post/[slug]`. Sin dependencias nuevas, sin cambios de esquema ni de server
actions: se sigue guardando markdown en `content`.

## Archivos modificados

| Archivo | Cambio |
|---|---|
| `src/components/ui/write-editor.tsx` | Estado `mode: 'write'\|'preview'` (default `write`); componente `ModeTabs` (tabs Write\|Preview); columna del editor reestructurada: write-block oculto con `hidden` en preview (textarea `body` NO se desmonta), preview-block con título Playfair + `<MarkdownContent content={body}>`; toolbar desktop y `MobileEditorToolbar` solo en write. Import de `MarkdownContent`. Comentario de cabecera actualizado. |
| `src/components/ui/write-editor.test.tsx` | +5 tests del toggle/preview (ver abajo). |
| `e2e/write.spec.ts` | +1 test e2e del flujo Preview → publicar → `/post/[slug]` coincide. |

(Metadatos: `feature_list.json` queda `in_progress`; `progress/current.md`
actualizado; este informe.)

## Decisiones de diseño

1. **Ubicación del toggle.** En la cabecera de la columna del editor (donde
   estaba la `EditorToolbar`, ~`write-editor.tsx:264`). Coherente con el Editor
   Bar de Pencil (`Mkyd0`/`P9L6xs`): el bar conserva logo/Save draft/Publish/
   avatar (desktop) y X/Draft/Publish (mobile); el toggle vive justo bajo el bar,
   al inicio del lienzo de escritura. En desktop la sidebar Story settings sigue
   a la derecha y **editable también en preview** (tags/visibility/fecha/stats).
2. **Lenguaje visual del toggle = tabs del producto** (`LibraryTabs`, frame
   `N5LvLh`): Geist 14, activo `font-semibold text-text-primary` + subrayado 2px
   `accent-primary`, inactivo `text-muted`, rule inferior. Accesible:
   `role='tablist'` + `role='tab'` + `aria-selected`. Es un toggle de UI, no
   navegación, así que no usa enlaces.
3. **No desmontar el cuerpo.** El bloque write (incluido `<textarea name='body'>`)
   se oculta con la clase `hidden` en preview en vez de desmontarse — mismo
   criterio que la sidebar solo-desktop (`max-md:hidden`). Así `formData.get('body')`
   sigue llegando en el submit y la selección/estado del textarea no se pierde.
   El cover (`<input type='hidden' name='cover'>`, raíz del form) y los
   `topicIds`/`visibility`/`publishAt` ya eran estado controlado: sobreviven al
   cambio de modo sin tocar nada.
4. **Render reusado, no duplicado.** Preview monta `<MarkdownContent content={body}>`
   — el MISMO componente que el artículo (`post-article.tsx:205`). Se hereda
   gratis la tipografía por elemento y la seguridad (sin `rehype-raw`: un
   `<script>` queda como texto). El título del preview usa la clase del Article
   Header (`font-heading text-5xl ... max-md:text-[30px]`). El contenedor del
   preview replica el ancho del artículo (`w-[720px] max-w-full max-md:w-full`).
5. **Mobile.** No hay sidebar (no la dibuja `P9L6xs`); el modo es un toggle. En
   preview se oculta también la `MobileEditorToolbar` (barra de formato inferior),
   que solo tiene sentido escribiendo. El preview es usable a 390px (ver capturas).
6. **`mode` es estado de UI local**: no viaja al form ni se persiste.

## Cero hex / dark mode

- No se introdujo ningún literal hex (verificado: `./init.sh` paso 5 "Cero
  literales hex fuera de globals.css" en verde). Todo son tokens
  (`text-text-*`, `bg-accent-*`, `border-accent-primary`, `border-border-subtle`).
- Dark mode: como el render reusa los tokens themed de `MarkdownContent`, el
  preview se ve correcto en dark sin cambios (ver capturas dark).

## Tests

### Unit (`src/components/ui/write-editor.test.tsx`) — 22 verdes (17 previos + 5 nuevos)
- arranca en Write (tab Write `aria-selected=true`), textarea `Story`/`name=body`
  visible, sin preview montado.
- al pulsar Preview: título Playfair (`font-heading`) + cuerpo por
  `MarkdownContent` (negrita real `STRONG`, blockquote), toolbar `hidden`.
- **seguridad (f39)**: un `<script>` en el body NO crea nodo `<script>`
  (`container.querySelector('script')` null, `window.__pwned` undefined).
- en preview el `textarea[name='body']` sigue en el form y conserva el texto al
  volver a Write.
- publicar **desde** preview envía `title` y `body` (no se pierden al cambiar de
  modo).

### E2E (`e2e/write.spec.ts`) — flujo nuevo desktop verde
- signin → `/write` → escribir título + cuerpo con formato (negrita/cita/heading/
  lista/link) → **Preview** muestra el resultado (heading `level 1`, `<strong>`,
  `<blockquote>`, `<li>`, sin `**...**` crudo) → elegir topic → **Publish** →
  `/post/[slug]` con el mismo formato (`article strong`, `article blockquote`).
  Skip en mobile (el flujo de publicado usa la sidebar Story settings,
  solo-desktop por `P9L6xs`), igual que el flujo write existente.
- No se rompió ningún spec/unit existente listado en `explore_editor.md §5`
  (write/scheduled-publish/post-visibility/cover/mobile siguen como estaban; el
  textarea `Story`/`name=body` sigue accesible en el estado por defecto).

## Verificación ejecutable

- `./init.sh` → **verde** (lint neostandard, typecheck estricto, hex-check,
  **732** unit en 127 files; antes 727).
- `./init.sh --full` (stack local arriba):
  - **Integración**: en el primer intento 2 int tests fallaron
    (`get-feed-posts.int.test.ts`, `seed.int.test.ts`) por **estado sucio de la
    DB local** (un post "ok" publicado y un `cover_image` con URL de Storage,
    restos de runs e2e/manuales previos — `init.sh --full` corre `test:int` sin
    `db:reset` antes). Tras `pnpm db:reset` → `pnpm test:int`: **150/150 verdes**.
    Ninguno de esos archivos lo toca esta feature (solo `write-editor*` y
    `e2e/write.spec.ts`). No es regresión.
  - **Build de producción**: verde.
  - **E2E** (suite completa, db reseteada antes): write.spec (incl. el nuevo
    Preview) verde; el resto pasa salvo 1 flaky de timing en
    `a11y-seo.spec.ts:21` (foco en `<h1>` de `/authors` tras navegar, vía
    `requestAnimationFrame`, bajo carga paralela) que **pasa en re-run aislado**
    (6/6) y no tiene relación con `/write`.

## Fidelidad visual (capturas reales vs Pencil)

> **Nota de entorno:** las herramientas MCP `pencil` NO estaban disponibles en
> mi sesión de implementer (`get_editor_state`/`batch_get`/`get_screenshot` no
> existen en el contexto, y `ToolSearch` está deshabilitado). Comparé contra los
> **exports de Pencil ya cacheados** en `progress/design-refs/` (`Mkyd0.jpeg`,
> `P9L6xs.jpeg` del editor; `b7LwnQ.jpeg`, `k2AKJQ.jpeg` del artículo) — son las
> mismas imágenes que devolvería `get_screenshot`. Las variantes dark/mobile
> exactas (`GwdzM`, `i1Spm`, `ViaBi`) no están cacheadas, pero el editor y el
> artículo light + el comportamiento por tokens cubren la verificación.

Capturas reales tomadas con Playwright a **1440×900** y **390×844**, en light y
dark, modo write y preview (en `progress/design-refs/`):

| Archivo | Qué muestra |
|---|---|
| `impl-f44-desktop-light-write.png` | Tabs (Write activo), toolbar, markdown crudo en el textarea, sidebar. |
| `impl-f44-desktop-light-preview.png` | Preview: título Playfair + cuerpo renderizado (negrita, cita con borde accent, heading Playfair, lista, link accent) = `b7LwnQ`. Sidebar visible. Toolbar oculta. |
| `impl-f44-desktop-dark-{write,preview}.png` | Idem en dark: superficie oscura, texto claro, accents/borde de cita/link correctos (tokens themed). |
| `impl-f44-mobile-light-write.png` | Editor Bar mobile (X/Draft/Publish), tabs a 390px, markdown crudo, M Toolbar inferior visible. |
| `impl-f44-mobile-light-preview.png` | Preview a 390px: artículo legible (= `k2AKJQ`), M Toolbar oculta. Usable en mobile. |
| `impl-f44-mobile-dark-preview.png` | Preview mobile dark correcto. |

**Conclusión visual:** el toggle es coherente con el Editor Bar (`Mkyd0`/`P9L6xs`)
y el preview coincide con el Article (`b7LwnQ`/`k2AKJQ`) en light y dark, desktop
y mobile, porque reusa `MarkdownContent`. Sin desviaciones de layout/color/
tipografía.

## Acceptance (f44) — checklist

- [x] Control Write/Preview en el Editor Bar; en Preview se ve título + cuerpo
      como se publicará, con la tipografía del diseño.
- [x] Mismo render seguro del artículo (f39): `<script>` no ejecuta; negrita/
      cursiva/cita/lista/link/código/imagen igual que en `/post/[slug]`.
- [x] Cambiar de modo no pierde contenido ni topic/cover/visibilidad/fecha; se
      sigue guardando markdown (sin cambios de esquema).
- [x] Fiel en light y dark; usable en mobile (toggle); cero hex fuera de
      `globals.css`.
- [x] Unit del toggle/preview (render seguro) + E2E (formato → Preview →
      publicar → `/post/[slug]` coincide); `./init.sh --full` verde (int tras
      `db:reset`; e2e con re-run aislado del flaky de a11y).
- [x] Verificación visual contra `Mkyd0`/(`GwdzM` por tokens) y `b7LwnQ`
      registrada aquí, con capturas en `progress/design-refs/impl-f44-*`.

## Bloqueos

Ninguno funcional. Única limitación de entorno: MCP `pencil` no disponible en la
sesión de implementer (mitigado con los exports cacheados, como se explica
arriba).
