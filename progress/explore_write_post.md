# Explore — Write Post (feature 10: write_post)

> Verificado por el leader el 2026-06-11 con `mcp pencil batch_get`
> (readDepth 7, includePathGeometry) contra `my-blog.ui.lib.pen`. Subagentes
> sin MCP pencil: este archivo + `progress/design-refs/Mkyd0.jpeg` son la
> fuente de verdad.

## Frame Write Post — `Mkyd0` (1440×1100)

Vertical, fill `$surface-primary`, clip. **SIN TopNav ni Footer** — tiene su
propio Editor Bar. → la ruta `/write` NO va en `(main)`: créale un route
group propio (p. ej. `(editor)`) con layout mínimo. El middleware de la f8
ya la protege (sin sesión → /signin).

### Editor Bar `U6NGn` — space-between, padding [18,64]

- Izq (gap 16): "gusblog" Playfair 22/700 (link a `/`) + **Draft Badge**
  (gap 6): lucide `check` 14 + "Draft saved 2 min ago" Geist 13
  `$text-muted` → en código: estado REAL del draft ("Draft" sin guardar /
  "Draft saved <hora>" tras guardar / "Published").
- Der (gap 14): Button Secondary 106×42 + Button Primary "Publish" 102×42 +
  Avatar del usuario (36, ring crayon).
- **Decisión (desviación documentada):** el botón secondary del diseño dice
  "Preview"; el acceptance exige crear DRAFTS y no hay feature de preview →
  se renderiza como **"Save draft"** (mismo estilo/tamaño). Registrar en la
  comparación visual.
- Bar Rule 1px `$border-subtle` full width debajo.

### Editor Content `SB7Si` — horizontal, justify center, gap 56, padding [48,80,64,120]

#### Editor Column (width 760, vertical, gap 32)

1. **Toolbar**: pill `$surface-card`, radius-full, padding [10,20], gap 18,
   `--shadow-featured`; iconos lucide 18 `$text-secondary`: bold, italic,
   underline, | sep 1×18 border-subtle |, link, quote, list, | sep |,
   image, code. **Decisión:** decorativa `aria-hidden` (el contenido es
   texto plano como el seed; nada de rich text ni botones muertos
   clickeables).
2. **Title input**: Playfair 44/700 lh 1.15, placeholder estilo título
   (input/textarea transparente sin borde).
3. **Body**: textarea de párrafos (texto plano, separación `\n\n` como el
   seed), Inter 17 lh 1.7, transparente, auto-creciente.
4. **Cover Dropzone**: height 180, radius-xl, fill `$surface-card`, stroke
   `$border-subtle` 1.5, centrado: lucide `image-plus` 28 + "Add a cover
   image — drag and drop or browse" Geist 13 `$text-muted`. **Decisión:**
   sin backend de upload — al activarlo abre un selector accesible con las
   ilustraciones de `public/images/` (grid de generated-*.png); elegida una,
   la dropzone muestra la imagen (con opción de quitar). El copy del diseño
   se mantiene.

#### Settings Sidebar (width 320, vertical, gap 24, padding 24)

`$surface-card` + paper-grain multiply, radius-xl, `--shadow-featured`:

1. "Story settings" Playfair 20/700.
2. **TAGS** (label Geist 12/500 letterSpacing 0.5 muted): fila gap 8 de
   TagPills seleccionados + pill outline "Add tag" (lucide `plus` 12 +
   Geist 12 muted, stroke border-subtle, radius-full, padding [5,14]).
   **Decisión:** selector de topics EXISTENTES (`getTopics` de la f5):
   "Add tag" abre lista accesible de topics; cada pill seleccionada se
   puede quitar; exigir ≥1 topic para publicar.
3. **VISIBILITY**: radio Public (ellipse 16 fill+stroke `$accent-primary`,
   "Public" Inter 14/600 + "Anyone can read this story" Geist 12 muted) y
   Unlisted (ellipse stroke muted, Inter 14 normal + "Only people with the
   link"). **Decisión:** el esquema solo tiene draft|published → Public
   seleccionado; Unlisted deshabilitado honesto (`disabled` + title).
4. **PUBLISH DATE**: label + fila radius-md stroke border-subtle padding
   [10,14]: lucide `calendar` 16 + "Publish now" Inter 14. **Decisión:**
   estático no interactivo (no hay scheduling en el backlog).
5. Rule 1px → **Stats Row** space-between: "N words" y "~N min read" Geist
   12 muted — REALES, computados del body (reutiliza `reading-time.ts`).
6. **Companion Illustration**: height 170, radius-lg, imagen
   `public/images/generated-1781129667390.png`, stroke crayon 1.5 + sombra
   crayon (2,3).

## Funcionalidad (acceptance)

- **Slugify**: util pura `src/lib/slugify.ts` (lowercase, sin acentos,
  guiones, trim) CON test unit. Unicidad: el server action comprueba el
  slug y sufija (`-2`, `-3`… o sufijo corto) si existe.
- **Server Actions** (`lib/actions/posts.ts` o similar): `saveDraft`
  (insert/update posts status draft del usuario; devuelve id y hora para el
  badge) y `publishPost` (status published + published_at now + slug único;
  valida título, body y ≥1 topic; inserta post_topics) → redirect a
  `/post/[slug]`. RLS de la f4 ya restringe a dueño. Errores inline
  (patrón f8), sin pantalla rota.
- El post publicado debe aparecer en `/` (feed, published_at desc) y en
  `/post/[slug]` — sin trabajo extra si las queries de la f5 ya lo cubren.
- Anónimo en `/write` → redirect `/signin` (middleware f8 — re-asegúralo
  en E2E).
- Soporte barato de edición de drafts (`/write?draft=<id>` carga un draft
  propio): OPCIONAL — la f18 lo necesitará; hazlo solo si sale natural.
- E2E `e2e/write.spec.ts`: signin (usuario del seed, password
  SEED_USER_PASSWORD) → /write → título+cuerpo únicos por run → topic →
  cover → Publish → aterriza en /post/[slug] con el h1 → el post aparece
  en `/`. + /write anónimo redirige. Re-ejecutable (título único por run;
  ojo: el post queda en la DB — igual que los usuarios e2e, no debe romper
  `seed.int.test.ts` ni el orden del feed asumido por otros tests... si
  `e2e/home.spec.ts` asume títulos exactos del seed, revísalo y hazlo
  robusto sin debilitarlo).

## Protocolo de fidelidad visual adaptado

1. Implementer: compara contra `Mkyd0.jpeg` y registra en
   `progress/impl_write_post.md` (incluye la desviación Preview→Save draft).
2. Reviewer: captura `/write` logueado a 1440×1100 (`review-f10-write.png`)
   y compara. `./init.sh --full` OBLIGATORIO (acceptance).
3. Leader: comparación final vía pencil contra Mkyd0.
