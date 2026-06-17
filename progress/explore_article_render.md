# Explore — Render del cuerpo del artículo (para reusar en preview de `/write`)

> Solo lectura. Mapa preciso de cómo se renderiza HOY el cuerpo de un artículo
> publicado en `/post/[slug]`, con el objetivo de REUSAR el mismo render en una
> vista previa dentro del editor `/write`.

## TL;DR (la conclusión que importa)

- El cuerpo del artículo se renderiza con **`<MarkdownContent>`** —
  `src/components/ui/markdown-content.tsx`.
- Ese componente **NO lleva `'use client'`**, pero tampoco usa hooks, contexto
  ni imports server-only: es un componente **agnóstico** (server/client). Por
  eso **se puede importar y montar tal cual desde el editor client `/write`**
  sin tocar nada. Es el componente a reutilizar para el preview.
- Recibe **una sola prop de contenido**: `content: string` (markdown o texto
  plano) + un `className?` opcional. Para el preview basta con
  `<MarkdownContent content={body} className='...' />` usando el estado `body`
  que el editor ya tiene.
- Es **seguro**: usa `react-markdown` + `remark-gfm` SIN `rehype-raw`, así que
  HTML crudo (`<script>`, `<img onerror>`) queda como texto y nunca ejecuta.

---

## 1. Componente que renderiza el cuerpo del artículo

### `PostArticle` (contenedor del artículo completo)
`src/components/ui/post-article.tsx`

- Componente **puro de presentación**, sin fetching. Recibe `post` +
  `engagement` por props (`PostArticleProps`, `post-article.tsx:57-60`).
- **No** tiene `'use client'` (es Server Component por defecto). Las islas
  client (clap, bookmark, back) son sus propios componentes.
- El cuerpo del artículo lo delega a `<MarkdownContent>` en
  `post-article.tsx:205-208`:

  ```tsx
  <MarkdownContent
    content={post.content}
    className='w-[720px] max-md:w-full max-md:px-4'
  />
  ```

- Import en `post-article.tsx:8`:
  `import { MarkdownContent } from '@/components/ui/markdown-content'`.
- Comentario clave (`post-article.tsx:201-204`): el cuerpo es **markdown seguro
  (f39)**; un `<script>` NO se ejecuta (react-markdown sin rehype-raw).

### Página `/post/[slug]` (server, hace el fetch)
`src/app/(main)/post/[slug]/page.tsx`

- `export default async function PostPage` — **Server Component async**
  (`page.tsx:112`).
- Hace el fetch del post (`getPostBySlug`, `page.tsx:115`) y monta
  `<PostArticle post={post} engagement={...} />` (`page.tsx:147`).
- El `post.content` que llega a `PostArticle` es el **string crudo de la columna
  `content`** (markdown desde la f39, o texto plano del seed).

**Resumen 1:** el render del cuerpo NO está en la page ni en `PostArticle`
directamente — está encapsulado en `MarkdownContent`. `PostArticle` solo le pasa
`post.content`. Tanto la page como `PostArticle` son Server Components, pero
`MarkdownContent` es agnóstico (ver §5).

---

## 2. Feature 39 — render markdown SEGURO

`feature_list.json:516-528` (`id: 39`, `editor_rich_text_markdown`, `status: done`).

### Librería usada
- **`react-markdown`** + **`remark-gfm`**.
- Declaradas en `package.json` (sección `dependencies`):
  - `"react-markdown": "^10.1.0"`
  - `"remark-gfm": "^4.0.1"`
- Configuración del render: `src/components/ui/markdown-content.tsx`
  - Import: `markdown-content.tsx:1-2`.
  - Uso: `markdown-content.tsx:106-114`:
    ```tsx
    <ReactMarkdown remarkPlugins={[remarkGfm]} components={COMPONENTS}>
      {content}
    </ReactMarkdown>
    ```

### Seguridad (no ejecuta `<script>`)
- **NO usa `dangerouslySetInnerHTML`** en ningún punto (verificado: `grep` sin
  resultados en `markdown-content.tsx`).
- **NO habilita `rehype-raw`** (no hay `rehypePlugins`). react-markdown, por
  defecto, **no interpreta HTML crudo**: lo deja como TEXTO. Por eso un
  `<script>...</script>` en `content` se renderiza como texto literal, nunca
  como nodo `<script>` ejecutable.
- Documentado en los comentarios `markdown-content.tsx:4-7`.
- `remark-gfm` añade GitHub-flavored markdown (tablas, task lists, autolinks).

---

## 3. Mapeo EXACTO markdown → tipografía del diseño

Mapa de componentes reutilizable: constante **`COMPONENTS: Components`** en
`src/components/ui/markdown-content.tsx:20-97`. Es el mapa que se pasa a
`<ReactMarkdown components={COMPONENTS}>`. Tipografía exacta por elemento:

| Elemento MD | Renderiza | Clases Tailwind / tokens | Línea |
|---|---|---|---|
| `p` | `<p>` | `font-body text-[17px] leading-[1.7] text-text-secondary max-md:text-base` | `22-25` |
| `h1` | **`<h2>`** (degradado) | `font-heading text-3xl font-bold leading-[1.2] text-text-primary max-md:text-2xl` | `26-30` |
| `h2` | `<h2>` | `font-heading text-2xl font-bold leading-[1.25] text-text-primary max-md:text-xl` | `31-35` |
| `h3` | `<h3>` | `font-heading text-xl font-bold leading-[1.3] text-text-primary max-md:text-lg` | `36-40` |
| `strong` | `<strong>` | `font-semibold text-text-primary` | `41-43` |
| `em` | `<em>` | `italic` | `44` |
| `a` | `<a>` | `font-medium text-accent-text underline underline-offset-2` (+ `target=_blank rel=noopener noreferrer` si es externo) | `45-53` |
| `blockquote` | `<blockquote>` | `border-l-[3px] border-accent-primary pl-5 font-body text-[17px] italic leading-[1.7] text-text-secondary max-md:text-base` | `54-58` |
| `ul` | `<ul>` | `list-disc space-y-2 pl-6 font-body text-[17px] leading-[1.7] text-text-secondary max-md:text-base` | `59-63` |
| `ol` | `<ol>` | `list-decimal space-y-2 pl-6 font-body text-[17px] leading-[1.7] text-text-secondary max-md:text-base` | `64-68` |
| `li` | `<li>` | `pl-1` | `69` |
| `code` (inline) | `<code>` | `rounded-md bg-surface-secondary px-1.5 py-0.5 font-caption text-[15px] text-text-primary` | `70-74` |
| `pre` (fence) | `<pre>` | `overflow-x-auto rounded-lg bg-surface-secondary p-4 font-caption text-[15px] leading-[1.6] text-text-primary [&_code]:bg-transparent [&_code]:p-0` | `75-79` |
| `img` | `<img>` plano | `w-full rounded-xl shadow-featured` + `loading='lazy'` | `80-95` |
| `hr` | `<hr>` | `border-t border-border-subtle` | `96` |

Notas de diseño relevantes para el preview:
- **Fuentes**: `font-heading` = Playfair (headings), `font-body` = Inter (texto),
  `font-caption` = fuente de código/captions. Son los tokens del proyecto; no
  hay hex hardcodeado (cumple regla dark-mode).
- **`h1` markdown se renderiza como `<h2>`** a propósito (`markdown-content.tsx:26-30`):
  el `<h1>` de la página es el título del artículo; el cuerpo no debe introducir
  otro `<h1>` (jerarquía a11y).
- **Contenedor**: el wrapper del propio `MarkdownContent` aporta el gap entre
  bloques: `flex flex-col gap-7 max-md:gap-5` + el `className` recibido
  (`markdown-content.tsx:108`).
- **`img` es `<img>` plano (no `next/image`)** a propósito
  (`markdown-content.tsx:80-95`): el markdown puede traer URLs externas
  arbitrarias y `next/image` exige whitelist de dominios. Esto **favorece el
  preview** (no depende de la config de next/image).
- **Links externos** abren en pestaña nueva con `rel` seguro; relativos no
  (`isExternalHref`, `markdown-content.tsx:16-18`, aplicado en `45-53`).

---

## 4. Utilidades relacionadas en `src/lib/`

### `deriveExcerpt` — `src/lib/excerpt.ts:37-50`
- NO interviene en el render del cuerpo. Deriva el **excerpt en texto plano** del
  primer párrafo del `content`, **limpiando la sintaxis markdown**
  (`stripMarkdown`, `excerpt.ts:17-35`) y truncando a 180 chars en límite de
  palabra.
- Lo consume la capa de acciones, no la UI:
  `src/lib/actions/posts.ts:6` (import), `posts.ts:129` y `posts.ts:208` (al
  guardar draft / publicar).
- Tests: `src/lib/excerpt.test.ts`.

### Helpers de markdown del EDITOR — `src/lib/editor/markdown-insert.ts`
- Helpers PUROS de inserción/envoltura de markdown sobre el textarea del cuerpo
  (`wrapSelection`, `prefixLines`, `wrapCodeBlock`, `insertLink`, `insertImage`,
  y el dispatcher `applyCommand`), `markdown-insert.ts:28-142`.
- Es lo que hace funcional la toolbar del editor (insertan `**`, `> `, `- `,
  `[sel](url)`, etc.). **No renderizan** — solo manipulan el string del textarea.
- Tipo `MarkdownCommand` en `markdown-insert.ts:16-24`.
- Tests: `src/lib/editor/markdown-insert.test.ts`.
- No hay otro helper de "render markdown" en `src/lib/`: el render vive
  íntegramente en `markdown-content.tsx`.

---

## 5. ⭐ LO MÁS IMPORTANTE — qué reutilizar para el preview en `/write`

### Componente a reutilizar
**`MarkdownContent`** — `src/components/ui/markdown-content.tsx:106-114`.
Export nombrado: `export function MarkdownContent(...)`.

### Props (`MarkdownContentProps`, `markdown-content.tsx:99-104`)
```ts
interface MarkdownContentProps {
  content: string      // cuerpo en markdown (o texto plano del seed)
  className?: string   // clases del contenedor (gap entre bloques, ancho)
}
```
- **Recibe el string de markdown directamente** (`content`). El editor ya tiene
  ese string en su estado `body` (`write-editor.tsx:108`,
  `const [body, setBody] = useState(...)`). El textarea del cuerpo está
  controlado y su `value={body}` (`write-editor.tsx:236`). → El preview sería
  literalmente `<MarkdownContent content={body} />`, reactivo a cada tecla.

### ¿Client o server? → AGNÓSTICO (esta es la clave)
- `markdown-content.tsx` **NO declara `'use client'`** (primera línea es el
  import de `react-markdown`, no la directiva).
- Pero **tampoco usa** hooks de React, contexto, `next/headers`, ni nada
  server-only. Es un componente de render puro a partir de props.
- Un componente sin `'use client'` que **no** usa APIs server-only **se puede
  importar y renderizar dentro de un Client Component sin problema**: al
  importarse desde un módulo client, queda del lado client automáticamente. NO
  hace falta añadirle `'use client'`.
- `react-markdown` v10 funciona en client sin configuración extra.

### Qué haría falta para usarlo en el editor client `/write`
El editor `WriteEditor` (`src/components/ui/write-editor.tsx:1`) ES client
(`'use client'`). Para añadir un preview:
1. Importar `MarkdownContent` en `write-editor.tsx`.
2. Renderizar `<MarkdownContent content={body} className='...' />` donde se
   quiera el preview (p. ej. una columna/tab "Preview" junto al textarea del
   cuerpo, `write-editor.tsx:229-238`).
3. Para que el preview se vea IGUAL que el artículo, pasar un `className` con el
   mismo ancho/padding que usa `PostArticle` (`'w-[720px] max-md:w-full
   max-md:px-4'`, copiado de `post-article.tsx:207`) — o el ancho de la columna
   del editor.
4. Nada más: las clases de tipografía (Playfair/Inter, tokens) viven dentro del
   mapa `COMPONENTS` y viajan con el componente; el dark-mode funciona porque
   todo son tokens (`text-text-*`, `bg-surface-*`, `accent-*`), sin hex.

### Riesgos / cosas a vigilar
- **Riesgo bajo de boundary**: como `MarkdownContent` es agnóstico y sin estado,
  no hay choque server/client. (Si en el futuro alguien le metiera un import
  server-only, rompería el editor — hoy no es el caso.)
- **Imágenes**: usa `<img>` plano, no `next/image` → el preview NO depende de la
  whitelist de dominios de next/image. Ventaja para el preview.
- **Paridad visual**: el render es idéntico SOLO si el contenedor da el mismo
  ancho/contexto tipográfico. El gap entre bloques ya lo aporta el propio
  componente (`gap-7`); el ancho lo decide el `className` que le pases. Si la
  columna del editor es más angosta que 720px, el texto se verá igual de estilo
  pero con line-length distinto (esperable).
- **Seguridad heredada gratis**: al reutilizar el MISMO componente, el preview
  también es inmune a `<script>`/HTML crudo. No hay que re-implementar nada.
- **No reinventar el render**: el acceptance de la f39 ya exige paridad de
  tipografía artículo↔markdown; reutilizar `MarkdownContent` la garantiza por
  construcción. Implementar un segundo render en el editor sería duplicación y
  riesgo de divergencia.

---

## 6. Tests existentes (render del artículo + seguridad)

### Unit — render markdown (los más relevantes para el preview)
`src/components/ui/markdown-content.test.tsx` (cubre el componente a reutilizar):
- `:7-13` negrita/cursiva/código inline con tipografía del diseño.
- `:15-21` blockquote (`border-l-[3px] border-accent-primary`).
- `:23-29` listas `ul/li`.
- `:31-38` links: clase de link + `target=_blank` + `rel=noopener noreferrer` en
  externos.
- `:40-44` link relativo NO abre en pestaña nueva.
- `:46-51` imágenes: `<img>` plano + `alt` + `loading='lazy'`.
- `:53-58` bloques de código (fence) → `pre>code`.
- `:60-63` headings markdown → `font-heading` (Playfair).
- `:65-71` texto plano del seed degrada a `<p>` Inter 17/1.7.
- **SEGURIDAD** `:73-81` — un `<script>` NO produce nodo `<script>` ejecutable
  (queda como texto, `window.__pwned` no ejecuta).
- **SEGURIDAD** `:83-90` — `<img src=x onerror=...>` crudo no sobrevive como
  atributo (la etiqueta HTML cruda no se interpreta).

### Unit — artículo completo
`src/components/ui/post-article.test.tsx`:
- `:132-142` el content plano del seed se renderiza como párrafos markdown
  Inter 17/1.7 (vía `MarkdownContent`).
- **SEGURIDAD** `:144-153` — renderiza negrita/cita/lista del cuerpo y un
  `<script>` en el content NO produce nodo script (`container.querySelector('script')` es null).

### Unit — helper de inserción del editor
`src/lib/editor/markdown-insert.test.ts` (toolbar; no es render pero es f39).

### Unit — excerpt
`src/lib/excerpt.test.ts` (limpieza de markdown → texto plano).

### E2E
- `e2e/write.spec.ts`: flujo signin → `/write` → draft → topic → cover →
  publish → visible en feed (`write.spec.ts:12`, `:58-63`). **NO** ejercita la
  toolbar de formato ni el path de seguridad del `<script>`.
- `e2e/article.spec.ts`: navega a `/post/[slug]` desde una card; valida la
  página del artículo en general, **sin** asserts específicos de markdown ni de
  `<script>`.
- **Conclusión e2e**: la cobertura del render markdown y de la seguridad
  (`<script>`) vive en los **unit tests** (markdown-content.test.tsx +
  post-article.test.tsx), no en e2e.

---

## Apéndice — rutas rápidas

- Render reutilizable: `src/components/ui/markdown-content.tsx`
  (componente `MarkdownContent`, mapa `COMPONENTS` en `:20-97`).
- Consumidor actual del artículo: `src/components/ui/post-article.tsx:205-208`.
- Page server del artículo: `src/app/(main)/post/[slug]/page.tsx:112-157`.
- Editor client destino del preview: `src/components/ui/write-editor.tsx`
  (estado `body` en `:108`, textarea del cuerpo en `:229-238`).
- Helpers de inserción de la toolbar: `src/lib/editor/markdown-insert.ts`.
- Excerpt: `src/lib/excerpt.ts`.
- Deps: `package.json` → `react-markdown ^10.1.0`, `remark-gfm ^4.0.1`.
- Feature 39: `feature_list.json:516-528`.
