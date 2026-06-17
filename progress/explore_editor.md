# Mapa del editor `/write` (exploración para Preview + Date Picker)

> Objetivo: que otro agente pueda (a) añadir un modo **Write/Preview** que
> renderice el cuerpo markdown, y (b) **sustituir** el `<input type="datetime-local">`
> por un date picker custom — sin romper el formulario ni los tests.
>
> Hallazgo clave de ubicación: **la ruta NO está en `(main)` sino en
> `(editor)`** → `src/app/(editor)/write/page.tsx`. El route group `(editor)`
> existe para dar pantalla completa sin TopNav ni TabBar.

---

## 0. Índice de archivos (rutas absolutas no, relativas a la raíz del repo)

| Pieza | Archivo |
|---|---|
| Página (server component) | `src/app/(editor)/write/page.tsx` |
| Editor (client component, raíz del form) | `src/components/ui/write-editor.tsx` |
| Toolbar formato desktop | `src/components/ui/editor-toolbar.tsx` |
| Toolbar formato mobile (barra inferior fija) | `src/components/ui/mobile-editor-toolbar.tsx` |
| Helpers markdown puros (toolbar) | `src/lib/editor/markdown-insert.ts` |
| Cover picker (f42) | `src/components/ui/cover-image-picker.tsx` |
| Topic tag picker | `src/components/ui/topic-tag-picker.tsx` |
| Render markdown (REUSABLE para preview) | `src/components/ui/markdown-content.tsx` |
| Server Actions (save/publish/delete) | `src/lib/actions/posts.ts` |
| Núcleo puro (resolvePublishAt, deleteDraftRow) | `src/lib/actions/posts-core.ts` |
| Carga de draft para editar | `src/lib/queries/get-draft-for-edit.ts` |
| Upload de cover a Storage | `src/lib/storage/cover-upload.ts` |

---

## 1. Ruta y árbol de componentes del editor

### 1.1 Página — `src/app/(editor)/write/page.tsx`

- Server component `async`. Ruta protegida: `getSessionProfile`; si `null` →
  `redirect('/signin')` (`page.tsx:32-33`).
- Carga en paralelo `getTopics(supabase)` y `readdir(IMAGES_DIR)`
  (`page.tsx:35-38`). `coverOptions` = ilustraciones `public/images/generated-*.png`
  (`page.tsx:39-42`).
- Con `?draft=<uuid>` precarga un draft propio vía `getDraftForEdit`
  (`page.tsx:44-58`); cualquier id ajeno/inexistente/published → `notFound()`.
- Renderiza `<WriteEditor>` dentro de `<main id='main' tabIndex={-1}>`
  (`page.tsx:60-70`). Props: `user`, `userId`, `topics`, `coverOptions`,
  `initialDraft?`.

### 1.2 Editor — `src/components/ui/write-editor.tsx` (`'use client'`, línea 1)

Es **un único `<form>`** (`write-editor.tsx:157`) con
`action={publishAction}` y `aria-label='Write a story'`. Estructura visual:

```
<form action={publishAction}>                         (157)
  ├─ <input hidden name="draftId">                     (158)  ← saveState.draftId ?? initialDraft.id ?? ''
  ├─ <input hidden name="cover">                       (159)  ← cover ?? ''
  ├─ {selectedTopics.map → <input hidden name="topicIds">} (160-162)
  │
  ├─ <header> EDITOR BAR (U6NGn)                        (166-200)
  │    ├─ logo "gusblog" → '/' (desktop) + X cerrar → '/' (mobile)  (168-177)
  │    ├─ <DraftBadge savedAt={saveState.savedAt}>     (180)   ← "Draft" / "Draft saved 2:35 PM"
  │    ├─ <Button Save draft> formAction={saveAction}  (184-192) ← desktop only (max-md:hidden)
  │    ├─ <Button Publish>  type=submit                (193-195)
  │    └─ <BarAvatar>                                   (197)
  ├─ <div rule> h-px (separador, desktop)              (201)
  │
  ├─ <div> EDITOR CONTENT (SB7Si)                      (206)
  │    ├─ columna 760 (max-md:w-full)                  (207)
  │    │    ├─ <EditorToolbar onCommand={handleCommand}>  (208)  max-md:hidden
  │    │    ├─ {error && <p role="alert">}             (210-217)
  │    │    ├─ <textarea name="title">  TÍTULO         (219-227)
  │    │    ├─ <textarea ref={bodyRef} name="body"> CUERPO (229-238)
  │    │    └─ <CoverImagePicker>                      (240)
  │    │
  │    └─ <aside> STORY SETTINGS SIDEBAR (320w)        (246-335)  max-md:hidden
  │         ├─ <TopicTagPicker> (TAGS)                 (252-261)
  │         ├─ <fieldset> VISIBILITY (radios)          (263-299)
  │         ├─ PUBLISH DATE <input datetime-local>     (301-317)
  │         ├─ stats {wordCount} words / ~min read     (321-324)
  │         └─ imagen decorativa                       (326-334)
  │
  └─ <MobileEditorToolbar onCommand={handleCommand}>   (338)  barra inferior fija md:hidden
```

### 1.3 Editor Bar — estado draft / botón Publish

- **Draft Badge** (`write-editor.tsx:67-74`): muestra `'Draft'` cuando
  `saveState.savedAt === null`; tras guardar, `Draft saved <hora local>`
  (label en `savedAtLabel`, `:63-65`).
- **Save draft**: `<Button variant='secondary' formAction={saveAction}>`
  (`:184-192`). El `formAction` desvía el submit a la action `saveDraft`
  (en vez del `action` del form, que es publish). `disabled={pending}`.
- **Publish**: `<Button type='submit'>` (`:193-195`) → dispara el `action`
  del `<form>` = `publishAction`.
- `pending = savePending || publishPending` (`:152`); `error =
  publishState.error ?? saveState.error` (`:153`).

### 1.4 Campo de título (`name="title"`)

`<textarea name='title' aria-label='Title'>` (`write-editor.tsx:219-227`).
**Controlado**: `value={title}` / `onChange → setTitle`. `rows={1}` +
`[field-sizing:content]` (autogrow). Playfair 44px.

### 1.5 Textarea del CUERPO (`name="body"`)

`<textarea ref={bodyRef} name='body' aria-label='Story'>`
(`write-editor.tsx:229-238`). **Controlado**: `value={body}` /
`onChange → setBody`. `bodyRef` (`:131`) es la pieza sobre la que opera la
toolbar. Inter 17/1.7. **Este es el contenido que el modo Preview debe
renderizar** (es markdown).

### 1.6 Toolbar de formato markdown (feature 39)

Dos componentes con la **misma** lista de 8 comandos y el mismo handler:

- **Desktop** `editor-toolbar.tsx`: pill `role='toolbar' aria-label='Formatting'`.
  8 `<button type='button'>` agrupados (3/3/2) con 2 separadores. Cada uno
  `onClick={() => onCommand(command)}` (`editor-toolbar.tsx:58-69`).
- **Mobile** `mobile-editor-toolbar.tsx`: barra inferior fija
  (`fixed inset-x-0 bottom-0 ... md:hidden`, `:41`), mismos 8 comandos
  (`:44-55`).

Orden de comandos (ambas): `bold, italic, codeInline, link, quote, list,
image, codeBlock`. Decisión documentada: el "Underline" del diseño se
sustituye por **Inline code** (markdown no tiene subrayado).

**Helpers puros** `src/lib/editor/markdown-insert.ts`:
- `applyCommand(command, value, start, end): InsertResult`
  (`markdown-insert.ts:118-142`) — punto único; devuelve
  `{ value, selectionStart, selectionEnd }` sin tocar el DOM.
- `MarkdownCommand` = union de 8 strings (`:16-24`).
- Wiring en el editor: `handleCommand` (`write-editor.tsx:143-150`) lee
  `bodyRef.current` (value+selección), llama `applyCommand`, guarda la
  selección resultante en `pendingSelectionRef` y `setBody(result.value)`.
  Un `useLayoutEffect` sobre `[body]` (`:134-141`) restaura el foco y la
  selección tras el re-render del textarea controlado.

---

## 2. Los demás controles del editor (archivo · montaje · NOMBRE de campo)

### 2.1 Selector de topic — `TopicTagPicker`

- Archivo: `src/components/ui/topic-tag-picker.tsx`. Montado en sidebar
  (`write-editor.tsx:254-260`).
- **NO es un input nativo**: es estado React (`selectedTopics`, `:110`). Los
  valores llegan al form como **hidden inputs múltiples**
  `name="topicIds"` (`write-editor.tsx:160-162`), uno por topic seleccionado.
- API: `onAdd` / `onRemove` mutan `selectedTopics`. El picker abre un menú con
  los topics aún no elegidos (`topic-tag-picker.tsx:23-26`).

### 2.2 Cover picker (feature 42) — `CoverImagePicker`

- Archivo: `src/components/ui/cover-image-picker.tsx` (`'use client'`).
  Montado en columna principal (`write-editor.tsx:240`).
- Estado controlado en el editor: `cover` (`:109`). Llega al form como
  **hidden** `name="cover"` (`write-editor.tsx:159`, value `cover ?? ''`).
- Dos vías: dropzone real que sube a Supabase Storage `covers/<uid>/…` via
  `uploadCover` (`cover-image-picker.tsx:48-70`) y galería "Choose from
  library" (`:166-194`). El `uid` es `userId` (`write-editor.tsx:54, 240`).

### 2.3 Radio de visibilidad Public/Unlisted (feature 40)

- Inline en `write-editor.tsx:263-299` (no es componente aparte).
  `<fieldset>` con dos `<input type='radio' name='visibility'>`:
  - `value='public'` (`:271`), `value='unlisted'` (`:287`).
- **Controlado**: `checked={visibility === …}` / `onChange → setVisibility`.
  Estado `visibility` (`:115`), default `'public'`, precarga
  `initialDraft?.visibility`.
- **NOMBRE de campo en el form: `visibility`**.
- Sidebar es `max-md:hidden` pero los inputs **siguen en el DOM** → en mobile
  el submit manda `visibility=public` (default).

### 2.4 Control de fecha (feature 41) — `<input type="datetime-local">`  ← A REEMPLAZAR

- Inline en `write-editor.tsx:301-317`:
  ```tsx
  <input
    type='datetime-local'
    name='publishAt'              // ← NOMBRE EXACTO del campo
    aria-label='Publish date'     // ← los tests lo localizan por este label
    value={publishAt}
    onChange={(e) => setPublishAt(e.target.value)}
    className='w-full rounded-md border border-border-subtle bg-surface-input px-3.5 py-2.5 ...'
  />
  ```
- **Controlado**: estado `publishAt` (string, `write-editor.tsx:125`), default
  `''`. Texto de ayuda dependiente del value (`:314-316`):
  `''` → "Publishes now"; con valor → "Scheduled for later".
- El value es **hora local sin zona** en formato `YYYY-MM-DDTHH:mm`.
- **NOMBRE de campo en el form: `publishAt`**. Los drafts NO traen fecha
  (`getDraftForEdit` no la selecciona), así que al editar arranca vacío.

---

## 3. Flujo de guardado (Server Actions) y campos del form

### 3.1 Archivo y actions — `src/lib/actions/posts.ts` (`'use server'`)

- `saveDraft(prevState, formData)` (`posts.ts:110-174`) → guarda/actualiza
  draft (`status='draft'`). Devuelve `EditorFormState`.
- `publishPost(prevState, formData)` (`posts.ts:176-249`) → publica
  (`status='published'`), resuelve `published_at`, `revalidatePath('/','layout')`
  y `redirect('/post/<slug>')`.
- `deleteDraft(postId)` (`posts.ts:256-271`) → usado por el dashboard, no por
  el editor.
- `EditorFormState = { error, draftId, savedAt }` (`posts.ts:18-24`).

Ambas usan `useActionState` en el cliente (`write-editor.tsx:101-102`).

### 3.2 NOMBRES EXACTOS de TODOS los campos del form

Leídos en `readFields` (`posts.ts:49-60`) + `readVisibility` (`:36-38`):

| `name` del input | Tipo en el DOM | Se lee de FormData como | Notas |
|---|---|---|---|
| `draftId` | hidden | `formData.get('draftId')` | `''` → `null` (post nuevo) |
| `title` | textarea | `formData.get('title')` | trim; obligatorio |
| `body`  | textarea | `formData.get('body')` → `content` | **el markdown del cuerpo** |
| `cover` | hidden | `formData.get('cover')` → `coverImage` | `''` → `null` |
| `topicIds` | hidden × N | `formData.getAll('topicIds')` | array; ≥1 para publicar |
| `visibility` | radio | `formData.get('visibility')` | `'unlisted'` o si no → `'public'` (`:37`) |
| `publishAt` | datetime-local | `formData.get('publishAt')` | **solo lo lee `publishPost`** (`:197`), NO `saveDraft` |

> Importante para la feature: **conservar EXACTAMENTE estos `name`** (sobre
> todo `body`, `publishAt`, `visibility`, `topicIds`). El backend lee por
> nombre desde `FormData`; cambiar un `name` rompe el guardado en silencio.

### 3.3 Cómo se persiste `content` (markdown)

- `content: String(formData.get('body') ?? '').trim()` (`posts.ts:56`).
- Se escribe en `posts.content` tal cual (markdown crudo). El `excerpt` se
  deriva con `deriveExcerpt(fields.content)` (`:129, 209`).
- Al renderizar (`/post/[slug]`), `post.content` pasa por
  `MarkdownContent` (`post-article.tsx:205`). **El editor guarda markdown; el
  reader lo renderiza con react-markdown.** → Preview debe usar el mismo
  `MarkdownContent` para fidelidad 1:1.

### 3.4 Validación de `publishAt` (now vs futura vs pasada-inválida)

Toda la lógica está en `resolvePublishAt(raw, now=Date.now())`
(`src/lib/actions/posts-core.ts:34-46`), **función pura** (testeable sin DB).
Invocada en `publishPost` ANTES de tocar la DB (`posts.ts:197-198`): si falla,
no escribe nada.

Reglas (`posts-core.ts:34-46`):
- `''` / solo espacios → `{ ok:true, publishedAt: now }` (Publish now).
- No parseable (`Number.isNaN`) → `{ ok:false, error: INVALID_PUBLISH_DATE_MESSAGE }`
  (mensaje en `:27-28`). El form lo muestra inline (`role='alert'`).
- Pasada **dentro del margen** `PUBLISH_AT_PAST_TOLERANCE_MS = 60_000`
  (`:21`) → now() (el datetime-local no maneja segundos).
- Pasada **más allá** del margen → también now() (publica ya, decisión de
  producto; no rechaza).
- Futura (`> now + tolerancia`) → esa fecha (post programado:
  `published_at` futura, invisible para anon hasta entonces).

`new Date(raw)` interpreta el value como hora **local del servidor** (igual
criterio que `formatPostDate`), así que lo elegido y lo mostrado coinciden.

---

## 4. Estado del client component y QUÉ reusar para las dos features

`WriteEditor` es `'use client'`. Estado (todo en `useState`, líneas indicadas):

| Estado | Línea | Para qué |
|---|---|---|
| `saveState/publishState` (useActionState) | 101-102 | resultado de las actions |
| `title` | 107 | textarea título (controlado) |
| `body`  | 108 | **textarea cuerpo (controlado) — fuente del Preview** |
| `cover` | 109 | hidden cover |
| `selectedTopics` | 110 | hidden topicIds |
| `visibility` | 115 | radios |
| `publishAt` | 125 | **datetime-local — a reemplazar** |
| `bodyRef` / `pendingSelectionRef` | 131-132 | toolbar markdown |

**Por qué todo es controlado** (comentarios `:104-125`): React 19 resetea los
campos NO controlados al completar una form action; controlados, el texto
sobrevive a Save draft y a los errores. **Mantener este patrón** en las dos
features nuevas.

### 4.a Toggle Write/Preview que renderice el cuerpo

- **Reusar `MarkdownContent`** (`src/components/ui/markdown-content.tsx`):
  es un componente puro `({ content, className })` que ya usa el reader
  (`post-article.tsx:205`). Render seguro (sin `rehype-raw`), `remark-gfm`.
  Pasarle `content={body}`.
- Plan sugerido (sin romper nada):
  - Añadir estado local `const [mode, setMode] = useState<'write'|'preview'>('write')`.
  - Renderizar el toggle cerca de la `EditorToolbar` (`write-editor.tsx:208`).
  - En modo `write`: el `<textarea name='body'>` actual.
  - En modo `preview`: `<MarkdownContent content={body} />`.
  - **CRÍTICO**: el `<textarea name='body'>` debe seguir **montado en el DOM**
    cuando esté en preview (igual que la sidebar usa `max-md:hidden` en vez de
    desmontar), para que `formData.get('body')` siga llegando al submit.
    Opción segura: ocultar con clase (`hidden`) en lugar de desmontar; o, si se
    desmonta el textarea visible, dejar un `<input type='hidden' name='body'
    value={body}>` para no perder el campo. La toolbar (`bodyRef`) solo tiene
    sentido en modo write.
- Cuidado con los tests: `write-editor.test.tsx:118` exige que el textbox
  `Story` tenga `name='body'`; varios tests escriben en
  `getByRole('textbox', { name: 'Story' })` (`:169, 187, 261`). El textarea
  `Story` debe seguir accesible en el estado por defecto (write).

### 4.b Reemplazar el datetime-local por un componente custom

- **Contrato a preservar** para no romper backend ni tests:
  - El control debe seguir alimentando un campo del form con
    **`name='publishAt'`** y value en formato `YYYY-MM-DDTHH:mm` (hora local),
    porque `resolvePublishAt` hace `new Date(trimmed)` sobre ese string
    (`posts-core.ts:38`). Si el custom usa otro formato, debe normalizar a ese
    string antes de enviarlo (p. ej. un `<input type='hidden' name='publishAt'>`
    cuyo value setea el componente).
  - Debe seguir siendo **localizable por `aria-label='Publish date'`**: el
    e2e `scheduled-publish.spec.ts:47` hace `page.getByLabel('Publish
    date').fill(...)` y el unit test (`write-editor.test.tsx:130-134, 144-161`)
    usa `getByLabelText('Publish date')` y comprueba `name='publishAt'`.
    → Si el custom NO es un `<input>` rellenable por Playwright `.fill()`, hay
    que **ajustar esos tests** (están listados en §5) o mantener un input real
    detrás con ese aria-label.
  - Mantener el estado `publishAt` controlado (`write-editor.tsx:125`) y el
    texto de ayuda "Publishes now"/"Scheduled for later" (`:314-316`) que los
    tests verifican (`write-editor.test.tsx:134, 146-147`).
- La validación vive en el server (`resolvePublishAt`); el custom **no
  necesita** replicarla, solo producir el string correcto (vacío = publish now).

---

## 5. Tests existentes que tocan estos controles (no romper)

### 5.1 Unit / componente (Vitest + Testing Library)

- **`src/components/ui/write-editor.test.tsx`** — el más sensible. Casos que
  tocan los controles a modificar:
  - Título/cuerpo accesibles con `name` correcto: `:114-119` (Story → `name='body'`).
  - Stats de palabras escribiendo en `Story`: `:164-172`.
  - Save draft envía `title/body/cover/topicIds/draftId`: `:174-204`.
  - Visibility (radios) y envío `visibility=unlisted`: `:84-112, 276-296`.
  - **Publish date (f41)**: `:121-135` (input datetime-local, vacío, ayuda
    "Publishes now"), `:137-148` (futura → "Scheduled for later"), `:150-162`
    (envía `publishAt` al action). ← **estos cambian si el control deja de ser
    un `<input datetime-local>`**.
  - initialDraft precarga: `:236-296`.
- **`src/components/ui/editor-toolbar.test.tsx`** — 6 tests (mapeo de comandos,
  estilo del pill, `className` consumidor, `onCommand`).
- **`src/components/ui/mobile-editor-toolbar.test.tsx`** — 6 tests (barra fija,
  8 iconos, `onCommand`).
- **`src/lib/editor/markdown-insert.test.ts`** — tests puros de `wrapSelection`,
  `prefixLines`, `wrapCodeBlock`, `insertLink`, `insertImage`, `applyCommand`.
- **`src/lib/actions/posts-core.test.ts`** — `resolvePublishAt` (todos los
  casos now/futura/pasada/tolerancia/no-parseable: `:13-65`). **No tocar**: el
  contrato del string `publishAt` debe seguir cumpliéndolos.
- **`src/components/ui/markdown-content.test.tsx`** — tests del render que se
  reusará para Preview (útil para no regresionar al introducir el toggle).
- **`src/components/ui/cover-image-picker.test.tsx`**,
  **`src/components/ui/topic-tag-picker.test.tsx`** — controles adyacentes.
- **`src/lib/actions/posts-core.int.test.ts`** y
  **`src/lib/queries/scheduled-publish.int.test.ts`** — integración del
  programado contra Supabase local.

### 5.2 E2E (Playwright, contra `pnpm dev` + Supabase local seedeado)

- **`e2e/write.spec.ts`** — flujo completo signin → /write → draft → topic →
  cover → publish. Selectores: `getByRole('textbox', { name: 'Title' | 'Story'
  })`, `Save draft`, `Add tag`, `Choose from library`, `Publish`. Skip en
  mobile (sidebar solo-desktop, `:16`).
- **`e2e/scheduled-publish.spec.ts`** — **el más afectado por el date picker**:
  `page.getByLabel('Publish date').fill(localDatetimeValue(future))` (`:47`).
  Si el control deja de aceptar `.fill()` con `YYYY-MM-DDTHH:mm`, este spec hay
  que adaptarlo. Dos tests (futura no aparece en home; sin fecha sí). Skip
  mobile (`:22, 62`).
- **`e2e/post-visibility.spec.ts`** — usa el radio `visibility` (f40).
- **`e2e/cover-upload.spec.ts`** — cover picker (f42).
- **`e2e/mobile-core.spec.ts`** / **`e2e/mobile-extended.spec.ts`** — tocan el
  editor en viewport mobile (toolbar inferior, ausencia de sidebar).

---

## 6. Resumen accionable para el implementador

1. **Preview**: añadir estado `mode` y un toggle junto a la toolbar
   (`write-editor.tsx:208`); en preview renderizar
   `<MarkdownContent content={body} />`. **No desmontar** el `<textarea
   name='body'>` (ocultarlo con clase o respaldarlo con un hidden) para que el
   submit siga mandando `body`. Reusar `markdown-content.tsx` tal cual.
2. **Date picker custom**: reemplazar el bloque `write-editor.tsx:306-313`
   manteniendo (a) un campo con `name='publishAt'` y value `YYYY-MM-DDTHH:mm`
   local, (b) `aria-label='Publish date'`, (c) estado `publishAt` controlado,
   (d) la ayuda "Publishes now"/"Scheduled for later". La validación queda
   intacta en `resolvePublishAt` (server).
3. **Campos a NO renombrar**: `draftId, title, body, cover, topicIds,
   visibility, publishAt`.
4. **Tests a actualizar si el control de fecha cambia de naturaleza**:
   `write-editor.test.tsx` (`:121-162`) y `e2e/scheduled-publish.spec.ts`
   (`:47`). `posts-core.test.ts` NO debería cambiar.
