# Review — feature 10 `write_post`

**Veredicto:** APPROVED (ronda 2)

Un único hallazgo bloqueante (re-ejecutabilidad de la suite int); todo lo
demás está verde y bien hecho. El fix es pequeño y quirúrgico.

## Qué se verificó (evidencia ejecutada por el reviewer)

- `./init.sh` → verde (44 files / 213 tests unit; lint, typecheck, hex-check OK).
- `./init.sh --full` → **exit 0, todo verde** (supabase, test:int, build, e2e)
  en el momento de la ejecución.
- `pnpm e2e e2e/write.spec.ts` re-ejecutado después del --full → 3 passed /
  1 skipped (mobile). Re-ejecutable sin reset.
- **psql**: los posts e2e existen con `author_id` de `mayalinde` (usuario del
  seed), `status='published'`, `published_at` no nulo, slug único (query de
  duplicados → 0 filas) y `post_topics = 1` por post publicado. El draft
  intermedio existe (un run abortado quedó como `draft` con 0 topics — no
  afecta: los asserts filtran por `status='published'`).
- **Unicidad de slug con el MISMO título** (spec temporal de review, ya
  eliminado): dos publish consecutivos con título idéntico →
  `/post/e2e-review-same-title-<ts>` y `/post/e2e-review-same-title-<ts>-2`,
  sin error y aterrizando en el reader. La rama de sufijo de
  `resolveUniqueSlug` funciona end-to-end.
- `src/lib/slugify.ts` + test: acentos (NFKD), separadores colapsados,
  trim de guiones, dígitos, cadena vacía — completo.
- **Anónimo**: `curl -w` a `/write` sin sesión → `307` con
  `location=http://localhost:3000/signin`. También cubierto en E2E (ambos
  viewports).
- **Server Actions**: `saveDraft`/`publishPost` usan `createClient()` de
  `@/lib/supabase/server` (cliente de SESIÓN, no service role) → RLS real.
  Validan título / cuerpo / ≥1 topic con errores inline `role=alert`
  (patrón f8, verificado en RTL `write-editor.test.tsx:135` y en el flujo).
- **Draft badge real**: "Draft" → "Draft saved <hora>" tras `saveDraft`
  (E2E `write.spec.ts:41` + RTL). Título/cuerpo controlados sobreviven al
  reset de form actions de React 19 (RTL `write-editor.test.tsx:106`).
- **Stats reales**: word count del body + `readingTimeMinutes` (RTL
  `write-editor.test.tsx:68`).
- Tests RTL colocados en TODOS los archivos nuevos: `slugify`, `excerpt`,
  `editor-toolbar`, `cover-image-picker`, `topic-tag-picker`, `write-editor`,
  `(editor)/layout`, `(editor)/write/page`. Asserts concretos (roles,
  formdata, estados), no smoke tests.
- `e2e/home.spec.ts` + `e2e/article.spec.ts` re-ejecutados con los posts e2e
  extra en la DB → 7 passed / 1 skipped. Ningún assert del feed se rompió.
- Cero hex fuera de `globals.css`; cero `@supabase/supabase-js` en
  `src/components/` y `src/app/`; sin `console.log` ni TODOs; único lockfile
  `pnpm-lock.yaml`; `my-blog.ui.lib.pen` y `ejemplo-harness-subagentes-main/`
  intactos (git limpio en ambos). Feature 10 en `in_progress`, NO `done`.
- `write-editor.tsx` en `ui/` importando `lib/actions/posts`: mismo patrón ya
  aprobado en f8/f9 (`signin-form`, `reset-password-form`, etc.). Consistente.
- Dev servers matados al terminar (puerto 3000 down verificado).

## Hallazgo bloqueante

**`pnpm test:int` queda ROJO sin reset tras un flujo legítimo de `/write`.**

`src/lib/supabase/seed.int.test.ts:77` —
`expect(post.cover_image).toMatch(/^\/images\//)` falla con
`cover_image = null`.

Causa raíz: el acotado "a los autores del seed" (`.in('author_id', seedAuthorIds)`)
**no aísla los posts del seed**, porque `e2e/write.spec.ts` publica posts
COMO `maya.linde` (autora del seed). Funciona de chiripa solo porque ese spec
siempre elige cover; pero la cover es **opcional** en el editor (decisión
correcta: `publishPost` no la exige). Publicar sin cover desde la propia UI
— flujo 100% legítimo que esta feature habilita — rompe la suite int sin
`db:reset`, violando el criterio de re-ejecutabilidad que la propia
implementación declara (y que la f8 estableció como estándar). Verificado:
publiqué un post sin cover vía el flujo real y `pnpm test:int` → 1 failed
(52 passed). Esos posts siguen en la DB local: tras el fix, la suite debe
quedar verde con la DB tal cual está, sin reset.

## Checkpoints

- C1: [x] — arnés completo, `./init.sh` exit 0.
- C2: [x] — resuelto en ronda 2: `seed.int.test.ts` verde con la DB tal
  cual (posts e2e presentes), sin reset.
- C3: [x] — capas respetadas, cero hex, sin supabase-js en componentes,
  RLS intacta, sin console.log/TODOs, lockfile único, harness de referencia
  intacto.
- C4: [x] — resuelto en ronda 2: la suite int es robusta a los datos que
  la propia feature genera (53/53 sin reset). El resto ya estaba OK en la
  ronda 1: tests colocados en todo lo nuevo, lint/typecheck limpios, E2E
  presente, `--full` ejecutado por el reviewer, veredicto visual registrado
  arriba, 213 unit tests verdes.
- C5: [x] — sin archivos sospechosos (las capturas viven en
  `progress/design-refs/`); cierre de sesión e history pendientes del
  leader, como corresponde a una feature aún `in_progress`.

## Fidelidad visual (vs Mkyd0, 1440×1100)

**APROBADA** (con las desviaciones ya aceptadas por el leader)

- Frame comparado: Write Post (`Mkyd0`) — referencia
  `progress/design-refs/Mkyd0.jpeg` (sin MCP pencil en esta sesión; el
  leader hará la comparación final vía pencil).
- Captura propia del reviewer: `progress/design-refs/review-f10-write.png`
  (1440×1100, sesión de maya.linde vía page.fill en /signin).
- Composición idéntica: Editor Bar (logo Playfair + badge Draft izq.;
  botones secondary/primary + avatar con ring der.), rule 1px, toolbar pill
  con 8 iconos y 2 separadores alineada a la columna 760, título Playfair
  44 y cuerpo Inter 17 (placeholders en vacío), dropzone 180 surface-card
  con image-plus y el copy exacto, sidebar 320 surface-card con grain y
  sombra: Story settings / TAGS con "+ Add tag" / VISIBILITY (Public accent
  activo, Unlisted muted disabled) / PUBLISH DATE con calendar "Publish
  now" / rule / stats / ilustración del búho con marco crayon.
- Desviaciones: solo las YA aceptadas (Preview→"Save draft", badge inicial
  "Draft" sin hora, radios nativos con accent-color, toolbar decorativa,
  cover desde public/images). Ninguna otra evidente.

## Cambios requeridos

1. `src/lib/supabase/seed.int.test.ts` — acotar los DOS asserts de posts
   published a los posts del SEED de forma robusta a los posts e2e, p. ej.
   excluyendo `slug` con prefijo `e2e-` (mismo criterio ya usado en
   `src/lib/queries/get-feed-posts.int.test.ts:21`): añadir
   `.not('slug', 'like', 'e2e-%')` a las queries de los its de las líneas
   63 y 82, o filtrar en JS. El acotado por autor puede quedarse, pero no
   basta: maya.linde ES autora del seed y el e2e publica con ella.
2. Tras el fix, re-ejecutar `pnpm test:int` con la DB local TAL CUAL
   (contiene posts e2e publicados sin cover) y confirmar 53/53 verdes sin
   `db:reset`.

Nada más: el resto de la implementación (actions, slugify, RLS, E2E,
componentes, tests, fidelidad) está en condición de APPROVED en cuanto se
corrija el punto 1.

## Ronda 2

**Veredicto de la ronda: APPROVED.** Verificación del único cambio requerido,
ejecutada por el reviewer con la DB local TAL CUAL (sin `db:reset`):

- **Fix correcto y quirúrgico:** `src/lib/supabase/seed.int.test.ts` añade
  `.not('slug', 'like', 'e2e-%')` a las DOS queries de posts published
  (líneas 71 y 91), exactamente lo pedido y con el mismo criterio que
  `get-feed-posts.int.test.ts:21`. Comentario de cabecera actualizado.
- **No debilita el test:** `supabase/seed.sql` contiene **cero** slugs con
  prefijo `e2e-` (verificado por grep), así que la exclusión no recorta
  ningún post del seed; los asserts siguen exigiendo ≥20 posts con título,
  slug, excerpt, content, `cover_image` de `/images/`, `published_at` no
  nulo y ≥1 topic por post. Se mantiene además el acotado por
  `seedAuthorIds`; si el `beforeAll` fallara, la lista quedaría vacía y el
  assert de ≥20 fallaría ruidosamente (no hay pase silencioso).
- **Estado de la DB en el momento del test (psql):** 7 filas `e2e-%` — 1
  draft sin topics y 6 published, de las cuales **2 sin cover**
  (`e2e-review-same-title-…`): exactamente el caso que rompía la ronda 1.
- `pnpm test:int` → **13 files / 53 tests verdes SIN reset** (671ms).
- `./init.sh` → **exit 0, verde** (44 files / 213 tests unit; lint,
  typecheck, hex-check, feature_list OK).
- **Sin regresiones ni cambios colaterales:** mtimes confirman que el único
  archivo tocado en la ronda 2 es `seed.int.test.ts` (15:03); `posts.ts`,
  `write-editor.tsx`, `e2e/write.spec.ts` y `get-feed-posts.int.test.ts`
  intactos desde la ronda 1. Feature 10 sigue `in_progress` (1 in_progress
  en feature_list según init.sh), como corresponde antes del cierre del
  leader.
- **Sin dev servers huérfanos:** puertos 3000/3001 libres, ningún proceso
  `next dev`/`next-server` vivo.

Checkpoints C2 y C4 pasan ahora a `[x]`. Con C1–C5 completos, la feature 10
queda **APPROVED**.
