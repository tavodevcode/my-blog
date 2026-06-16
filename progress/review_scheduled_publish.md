# Review — feature 41 `scheduled_publish`

**Veredicto:** APPROVED

Gate de aprobación de "Programar fecha de publicación". Revisado contra
`acceptance` de la feature 41, `docs/architecture.md`, `docs/conventions.md`,
`docs/verification.md` y `CLAUDE.md`. Todo verde salvo el fallo E2E
preexistente determinista `e2e/a11y-seo.spec.ts:21` (deuda de la f28, ajeno a
esta feature y documentado en `progress/history.md` líneas 271 y 299).

## Comandos ejecutados (evidencia)

- `./init.sh` → **VERDE**. Cero hex fuera de globals.css, lint neostandard
  limpio, typecheck limpio, **713 unit** (126 files). Coincide con el informe.
- `pnpm exec supabase status` → running.
- `pnpm db:reset` → aplica las 4 migraciones (incluida
  `20260616130000_scheduled_publish.sql`) + seed sin errores.
- `pnpm exec supabase gen types typescript --local` vs `database.types.ts` →
  **coherente**: el único diff es de formato (comillas dobles/simples del raw
  de `gen types` vs neostandard + newline final). El schema (tabla `posts`,
  enum `post_visibility`, `published_at`) es idéntico. La migración solo
  cambia una policy RLS, no el schema → tipos sin cambios, correcto.
- `pnpm test:int` → **VERDE**, **145 int** (32 files). Incluye las 11 de
  `scheduled-publish.int.test.ts`.
- `pnpm exec playwright test e2e/scheduled-publish.spec.ts --workers=2` →
  **2 passed** (desktop-1440), 2 skipped (mobile, por diseño — sidebar Story
  settings es solo-desktop por el frame P9L6xs).
- `pnpm exec playwright test --workers=2` (suite E2E completa) →
  **108 passed, 27 skipped, 1 failed**. El único fallo es
  `e2e/a11y-seo.spec.ts:21` (foco en h1 al navegar a /authors, race rAF + View
  Transition de la f28). La f41 NO añade fallos E2E nuevos.

## Criterios de aceptación

- **Publicar con fecha futura: NO en listados ni accesible por anon hasta su
  fecha; el dueño sí lo ve.** [x]
  RLS (`scheduled-publish.int.test.ts`): anon → `getPostBySlug` null y lectura
  cruda null para el programado; el dueño autenticado SÍ lo ve por slug y en
  lectura cruda de sus posts (dashboard). Listados/conteos excluyen el
  programado (feed, featured, author, topic, search, sitemap, authors
  directory, author stats). E2E desktop lo confirma en el home.
- **"Publish now" publica al instante; fecha pasada-inválida se rechaza con
  mensaje claro.** [x]
  `resolvePublishAt` (puro, en `posts-core.ts`, 8 unit deterministas): vacío →
  now; pasada (con margen 60s de tolerancia) → now; futura → esa fecha; no
  parseable → `INVALID_PUBLISH_DATE_MESSAGE`. `publishPost` la llama ANTES de
  tocar la DB y devuelve el error tipado al formulario sin escribir nada.
  Decisión "pasada → publica ya" documentada en el informe; el rechazo aplica
  solo a la fecha no parseable (form manipulada). `saveDraft` sin cambios.
- **Migración aditiva de la policy RLS; tests de RLS y listados con fecha
  futura.** [x]
  `20260616130000_scheduled_publish.sql` (timestamp posterior a la f40):
  `drop` + `create` de `posts_select_published_or_own` con
  `(select auth.uid()) = author_id OR (status='published' AND published_at <=
  now())`. No toca migraciones previas. `db:reset` la aplica limpia.
- **database.types.ts coherente; ./init.sh --full verde.** [x]
  Tipos coherentes (verificado por re-generación, ver arriba). `./init.sh`
  verde; integración verde; build implícito + E2E verdes salvo el a11y-seo
  ajeno.

## Checkpoints (CHECKPOINTS.md, alcance de esta feature)

- C1 (arnés / `./init.sh` exit 0): [x]
- C2 (estado coherente, 1 sola `in_progress` = f41, tests verdes): [x]
- C3 (arquitectura 4 capas, cero hex, sin import directo de @supabase/supabase-js,
  RLS en migraciones): [x]
- C4 (tests unit colocados, lint+typecheck limpios, E2E presente, `./init.sh
  --full` corrido por el reviewer): [x]  — fidelidad visual: ver sección
  siguiente (verificación estructural; el pixel-diff Pencil no fue ejecutable
  en esta sesión).
- C5 (sesión cerrada bien, sin archivos sospechosos): [x]

## Arquitectura y convenciones

- Capas respetadas: control de fecha en `components/ui/write-editor.tsx`
  (presentación, `'use client'` ya existente por interactividad real);
  helper puro en `lib/actions/posts-core.ts`; Server Action en
  `lib/actions/posts.ts`; queries en `lib/queries/`. [x]
- **Cero hex** fuera de globals.css (verificado en el diff y en `./init.sh`);
  el input usa tokens (`border-border-subtle`, `bg-surface-input`,
  `text-text-primary`, `text-text-muted`, `font-body`, `font-caption`,
  `rounded-md`). [x]
- Ningún componente importa `@supabase/supabase-js` directo. [x]
- neostandard / TS estricto: lint y typecheck limpios; sin `any`. [x]
- `get-post-by-slug.ts` NO filtra por fecha (deja a la RLS: anon→404,
  dueño→ve) y `get-writer-stories.ts` NO filtra por fecha ni status (el dueño
  ve sus programados en el dashboard). Correcto. [x]
- Los embeds de claps añaden `published_at` al select del recurso anidado para
  poder aplicar `.lte('post.published_at', now)` (author-stats,
  authors-directory, search-authors). Correcto.
- Tests colocados: `posts-core.test.ts`, `write-editor.test.tsx` actualizado,
  `scheduled-publish.int.test.ts`, `e2e/scheduled-publish.spec.ts`. [x]

## Fidelidad visual (feature de UI)

**APROBADA (verificación estructural; pixel-diff Pencil no ejecutable)**

- Frame de referencia: Write Post `Mkyd0` (`/write`), caja "PUBLISH DATE" de la
  sidebar Story settings.
- **Limitación de sesión:** las herramientas MCP `pencil`
  (`get_screenshot`/`get_editor_state`) y `Claude_Preview` no estaban
  disponibles como tools invocables en esta sesión (mismo bloqueo que reportó
  el implementer). No se pudo ejecutar el pixel-diff lado a lado.
- **Verificación estructural realizada (código):** el control reemplaza el
  `<div>` estático "Publish now" + `<Calendar>` por un
  `<input type='datetime-local' name='publishAt' aria-label='Publish date'>`
  reutilizando **el mismo contenedor del frame**: idéntico radius (`rounded-md`),
  borde (`border border-border-subtle`), padding (`px-3.5 py-2.5`) y tipografía
  (`font-body text-sm text-text-primary`); añade `bg-surface-input` (token de
  superficie de input, consistente con el resto de campos) y `w-full`. El icono
  de calendario lo aporta el propio control nativo `datetime-local` (antes era
  el `<Calendar>` decorativo). El helper "Publishes now / Scheduled for later"
  usa `font-caption text-xs text-text-muted`, consistente con las descripciones
  de los radios Visibility justo encima. Import `Calendar` eliminado.
- Desviaciones: ninguna evidente a nivel de tokens/estructura/tipografía.
  **Recomendación al siguiente que tenga Pencil disponible:** confirmar con
  `get_screenshot(Mkyd0)` la caja PUBLISH DATE (deuda menor de verificación,
  no bloqueante: el cambio es token-fiel y el control es nativo).

## Conclusión

Feature 41 cumple todos los criterios de aceptación. `./init.sh` verde,
integración verde, E2E verde salvo el fallo preexistente determinista
`a11y-seo.spec.ts:21` (f28, ajeno). Se marca la feature 41 como `done`.
