# Implementación — Feature 10 `write_post`

Fuente del diseño: `progress/explore_write_post.md` + `progress/design-refs/Mkyd0.jpeg`
(sin MCP pencil en esta sesión, según protocolo adaptado del leader).

## Archivos nuevos

- `src/lib/slugify.ts` + `slugify.test.ts` — util pura: lowercase, sin
  diacríticos (NFKD + U+0300-U+036F), separadores colapsados a `-`, trim.
- `src/lib/excerpt.ts` + `excerpt.test.ts` — excerpt derivado del primer
  párrafo (≤180 chars, corte en palabra). El editor no tiene campo excerpt
  en Mkyd0, pero el feed y el seed sí lo usan.
- `src/lib/actions/posts.ts` — Server Actions `saveDraft` y `publishPost`
  (patrón f8: `EditorFormState` con error inline vía useActionState).
- `src/app/(editor)/layout.tsx` + test — route group propio sin TopNav ni
  Footer (Mkyd0 trae su propio Editor Bar; mismo patrón que `(auth)`).
- `src/app/(editor)/write/page.tsx` + test — Server Component protegido:
  `getSessionProfile` (redirect /signin de cinturón; el middleware f8 ya
  protege), `getTopics` y listado de covers `public/images/generated-*.png`
  vía `readdir` server-side.
- `src/components/ui/editor-toolbar.tsx` + test — toolbar decorativa
  (`aria-hidden`, sin botones muertos): 8 iconos lucide 18 + 2 separadores,
  pill surface-card radius-full shadow-featured.
- `src/components/ui/cover-image-picker.tsx` + test — dropzone 180 con el
  copy del diseño; al activarla abre dialog accesible con las ilustraciones
  de public/images (sin backend de upload); elegida una, muestra la imagen
  con botón "Remove cover image".
- `src/components/ui/topic-tag-picker.tsx` + test — TagPills seleccionadas
  quitables + pill outline "Add tag" que abre menú accesible con los topics
  EXISTENTES no seleccionados (getTopics, f5).
- `src/components/ui/write-editor.tsx` + test — orquestador client: Editor
  Bar (logo→/, Draft Badge con estado real, Save draft 106×42 secondary,
  Publish 102×42 primary, avatar 36 ring crayon con fallback monograma),
  rule 1px, columna 760 (toolbar, título Playfair 44, cuerpo Inter 17
  lh1.7, cover) y sidebar 320 (Story settings, TAGS, VISIBILITY con Public
  activo y Unlisted `disabled` honesto, PUBLISH DATE estático "Publish
  now", stats reales con `reading-time.ts`, companion illustration
  generated-1781129667390.png con stroke+sombra crayon).
- `e2e/write.spec.ts` — signin con usuario del seed (maya.linde,
  SEED_USER_PASSWORD) → /write → título único por run → Save draft (badge
  "Draft saved <hora>") → tag Craft → cover → Publish → /post/[slug] con h1
  → visible en `/`; y /write anónimo → /signin.

## Archivos modificados

- `src/lib/queries/get-feed-posts.int.test.ts` — el assert "más reciente
  del seed" ignora los posts e2e (slug prefijo `e2e-`, published_at=now);
  el orden desc se sigue verificando sobre TODO el feed. Sin esto, el spec
  de la f10 rompía la suite int sin db:reset.
- `src/lib/supabase/seed.int.test.ts` — asserts de posts acotados a los
  autores del seed (como ya estaban los de profiles): e2e/write.spec.ts
  publica posts reales y el test verifica el SEED.
- `e2e/home.spec.ts` / `e2e/article.spec.ts` — revisados, ya eran robustos
  (sin títulos exactos del feed); sin cambios.

## Decisiones de diseño

1. **Desviación documentada (la pide el explore):** el botón secondary del
   diseño dice "Preview"; el acceptance exige drafts y no hay feature de
   preview → se renderiza **"Save draft"** (mismo estilo/tamaño 106×42).
2. **Draft Badge real:** "Draft" sin guardar → "Draft saved <hora local>"
   tras `saveDraft` (el estado "Published" no llega a verse: publish
   redirige a /post/[slug]).
3. **Slug único:** `slugify(title)` + sufijo `-2, -3…` contra los slugs
   visibles; colisión residual con drafts ajenos (invisibles por RLS) se
   captura con retry por `23505` + sufijo aleatorio corto. Drafts también
   llevan slug (columna NOT NULL): se fija al crear y se regenera al
   publicar (cuando el título es el definitivo).
4. **Título y cuerpo controlados:** React 19 resetea los campos no
   controlados al completar una form action — "Save draft" vaciaba el
   título (regresión cazada por el E2E, cubierta ahora también en RTL).
5. **saveDraft sincroniza también cover y topics** (draft completo);
   `publishPost` valida título, cuerpo y ≥1 topic, fija `published_at` y
   redirige. Errores inline con `role=alert` (pill accent-secondary, f8).
6. **Topic 'Craft' en el E2E:** ningún int test asume su lista exacta de
   posts (poetry sí); la suite es re-ejecutable sin reset (verificado: e2e
   completo ×2 y `pnpm test:int` verde después SIN db:reset).
7. `?draft=<id>` NO implementado (opcional en el explore; lo natural aquí
   fue draftId vía estado del form — la edición de drafts llega en la f18).

## Verificación

- `./init.sh` → **verde** (44 test files, 213 tests unit; lint, typecheck,
  hex-check OK).
- `pnpm test:int` → 13 files / 53 tests verdes (antes y DESPUÉS del e2e,
  sin reset).
- `pnpm e2e` (suite completa, stack arriba) → 17 passed / 5 skipped
  (mobile, pendiente f21), incluye los 2 tests nuevos de write.
- `pnpm build` → OK (`/write` dynamic en el route group (editor)).
- Dev servers matados al terminar (puerto 3000 down verificado).

## Comparación visual (vs Mkyd0.jpeg)

Captura propia logueada a 1440×1100: `progress/design-refs/impl-f10-write.png`.

- Editor Bar: logo gusblog Playfair + badge a la izquierda; botones +
  avatar con ring crayon a la derecha; rule 1px debajo — ✓.
- Columna editor 760: toolbar pill con 8 iconos y separadores ✓, título
  Playfair 44/700 que envuelve a 2 líneas como el diseño ✓, párrafos Inter
  17 ✓, dropzone 180 surface-card con image-plus y el copy exacto ✓.
- Sidebar 320 surface-card+grain con sombra: Story settings, TAGS (pill +
  Add tag), VISIBILITY (Public activo accent, Unlisted muted), PUBLISH
  DATE con calendar, stats y la MISMA ilustración del búho con marco
  crayon ✓.
- Desviaciones conscientes: "Save draft" en lugar de "Preview" (decisión
  del explore, ver arriba); badge inicial "Draft" sin hora (estado real,
  no el mock "2 min ago" del diseño); radios nativos con accent-color en
  lugar del ellipse dibujado (mismo tamaño 16 y color accent-primary).

Pendiente del reviewer: `./init.sh --full` (obligatorio por acceptance) y
captura `review-f10-write.png`.

## Ronda 2 (fix del review)

Cambio requerido por `progress/review_write_post.md`: los dos asserts de
posts published de `src/lib/supabase/seed.int.test.ts` ("expone al menos 20
posts published…" y "cada post published del seed tiene al menos un
topic…") se acotaban solo por `author_id` de los autores del seed, pero
`e2e/write.spec.ts` publica con una autora del seed (maya.linde), así que
un post e2e sin cover/topic podía colarse y romper la suite sin db:reset.

- Fix: añadido `.not('slug', 'like', 'e2e-%')` a ambas queries (mismo
  criterio que `src/lib/queries/get-feed-posts.int.test.ts:21`) y comentario
  de cabecera actualizado. Único archivo tocado:
  `src/lib/supabase/seed.int.test.ts`.
- Verificación (criterio del reviewer): con la DB local TAL CUAL (contiene
  posts e2e publicados sin cover), `pnpm test:int` → **13 files / 53 tests
  verdes SIN `pnpm db:reset`**. Después `./init.sh` → **verde** (44 files,
  213 tests unit; lint, typecheck, hex-check OK).
