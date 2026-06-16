# Review — feature 42 `cover_image_upload`

**Veredicto:** APROBADO

Upload real de cover a Supabase Storage (drag-and-drop + browse) además de la
galería de `public/images/`. Revisado contra `feature_list.json` (acceptance f42),
`docs/architecture.md`, `docs/conventions.md`, `docs/verification.md` y `CLAUDE.md`.

## Comandos ejecutados (evidencia)

- `./init.sh` → **VERDE**. Lint neostandard limpio, typecheck limpio, **727 unit**
  (127 files), cero hex fuera de globals.css, único lockfile pnpm.
- `pnpm db:reset` → **VERDE**. La migración `20260616140000_cover_image_upload.sql`
  aplica **última y limpia** tras las previas (aditiva, no edita ninguna anterior).
- `pnpm test:int` → **VERDE**, **150 int** (33 files). El nuevo
  `cover-storage.int.test.ts` corre con **5/5** contra el stack local real.
- `pnpm exec vitest ... cover-storage.int.test.ts` (aislado) → **5/5 VERDE**.
- `./init.sh --full` → build de producción **OK**, int **VERDE**; e2e con
  workers SIN cap (default `pnpm e2e`, `fullyParallel`): 108 passed, 29 skipped,
  **3 failed** — todos AJENOS a la f42 (detalle abajo).
- `pnpm exec playwright test e2e/cover-upload.spec.ts --workers=2` → **2/2 desktop
  VERDE** (2 mobile skip por la sidebar Story settings, igual que `write.spec`).
- Re-run aislado de los specs que fallaron en paralelo:
  `reset-password.spec.ts:37` y `scheduled-publish.spec.ts:19` → **PASAN** con
  `--workers=2`. Son flakes de contención por la alta paralelización del default
  (varios specs firman/cierran sesión con el mismo usuario del seed en paralelo),
  no regresiones. Ninguno toca ficheros de la f42.
- `a11y-seo.spec.ts:34` (focus-trap del CoverImagePicker, **adaptado** por la f42
  a "Choose from library") aislado → **PASA**.

### Fallos e2e del `--full` (los 3) y su clasificación
1. `a11y-seo.spec.ts:21` — foco al `<h1>` tras navegar por Link. Deuda
   **preexistente DETERMINISTA de la f28** (gestión de foco post View Transition),
   documentada y fuera de scope. **Ajena.**
2. `reset-password.spec.ts:37` — flake de paralelismo; pasa en aislamiento. **Ajena.**
3. `scheduled-publish.spec.ts:19` — flake de paralelismo (f41); pasa en aislamiento. **Ajena.**

La f42 **no añade fallos nuevos**: su propio spec (`cover-upload.spec.ts`) pasa.

## Checkpoints
- C1 (arnés completo): [x] — `./init.sh` exit 0; archivos base/docs/husky presentes.
- C2 (estado coherente): [x] — una sola feature `in_progress` (la 42); tras este
  review pasa a `done` con sus tests verdes.
- C3 (arquitectura): [x] — 4 capas respetadas: helper PURO en `src/lib/storage/`
  (validación tipo/tamaño + `buildCoverPath` + `uploadCover` que recibe el cliente),
  cliente `@supabase/ssr` (`@/lib/supabase/client`) en el componente, picker como
  client component con interactividad real, página resuelve `profile.id` server-side
  y lo pasa como prop. **Ningún componente importa `@supabase/supabase-js` directo**
  (el único match en `cover-upload.ts` es un comentario; el tipo `TypedSupabaseClient`
  viene de `server.ts`, patrón ya establecido). RLS en `storage.objects`. Cero hex
  fuera de globals.css (drag-over usa `border-accent-primary`).
- C4 (verificación real): [x] — tests colocados (`cover-upload.test.ts`,
  `cover-storage.int.test.ts`, `cover-image-picker.test.tsx` adaptado, e2e
  `cover-upload.spec.ts`); lint/typecheck limpios; `--full` ejecutado por el reviewer.
- C5 (cierre): [x] — sin artefactos basura; feature reflejada en su estado correcto.

## Bucket + RLS (seguridad — lo más crítico)
**APROBADO.** `20260616140000_cover_image_upload.sql`:
- Crea el bucket `covers` con `public=true` (lectura pública del objeto),
  `on conflict do nothing` (idempotente).
- Policies en `storage.objects` con `auth.uid()` envuelto en `(select …)` (patrón
  del repo): `covers_read_public` (select anon+authenticated, `bucket_id='covers'`),
  `covers_insert_own_folder` / `covers_update_own_folder` / `covers_delete_own_folder`
  (insert/update/delete solo `authenticated` y `(storage.foldername(name))[1] =
  (select auth.uid())::text` → SOLO `covers/<uid>/…`).
- Verificado por el int (5/5, binario PNG real): dueño escribe en su carpeta (OK),
  intruso en carpeta ajena (insert **DENEGADO** + objeto inexistente), anon no sube,
  lectura pública sirve HTTP **200** `content-type: image/png`, intruso no borra el
  cover de otro (sigue 200). Migración **aditiva**; `db:reset` aplica limpio.

## Upload
**APROBADO.** `cover-image-picker.tsx`: dropzone con drag-and-drop real
(`onDragOver/Leave/Drop`) + browse (`<input type=file accept=png,jpeg,webp>`,
`sr-only`), validación vía helper puro `cover-upload.ts` (tipo png/jpeg/webp,
≤5 MB, no vacío), estados `uploading` (spinner + "Uploading…") y `error`
(`role=alert`), al terminar `onChange(publicUrl)`. La **galería de `public/images/`
(48 ilustraciones) se conserva** tras "Choose from library", con su focus trap.
El `uid` se propaga limpio desde `write/page.tsx` (`profile.id`). 4 capas OK.

## next/image
**APROBADO.** `next.config.ts` → `images.remotePatterns` con Storage local
(`http://127.0.0.1:54321`, path `/storage/v1/object/public/**`) + patrón de prod
derivado de `NEXT_PUBLIC_SUPABASE_URL` (ignora local y URL inválida). El e2e
verifica el render del cover de storage (no `/images/…`) en el editor y en
`/post/[slug]` por el path exacto del objeto subido.

## Tests
**APROBADO.** Int de RLS (5/5), unit del helper (validación, path en carpeta del
usuario, extensión por MIME, unicidad, fallback "cover", `COVER_ACCEPT_ATTR`),
unit del picker (dropzone+copy, accept, galería, drop de gif → error sin onChange,
resaltado drag-over, focus trap), e2e del flujo completo (browse → cover de storage
→ publish → render en /post) + drop de gif rechazado. Adaptaciones mínimas y
justificadas en `write.spec.ts` y `a11y-seo.spec.ts` (la galería ahora abre con
"Choose from library"), no scope ajeno.

## Otras reglas duras
**APROBADO.** Cero hex fuera de globals.css (verificado por `./init.sh`); sin
`console.log`/secrets hardcodeados; TS estricto; neostandard limpio; solo pnpm;
único lockfile.

## Fidelidad visual (UI)
**NO EJECUTADA — Pencil MCP no disponible en esta sesión** (igual que reportó el
implementer; `get_editor_state`/`get_screenshot` no se resuelven). No pude hacer
la comparación pixel a pixel contra el frame `Mkyd0` (`/write`).
Mitigación: el frame ya fue aprobado en las features 10 y 21 (`done`); este cambio
**no reinventa UI**, preserva en código las clases de dimensión/tokens/copy del
dropzone — verificado leyendo `cover-image-picker.tsx`: `h-[180px]` /
`max-md:h-[120px]`, `border-[1.5px]`, `bg-surface-card`, `rounded-xl`,
`ImagePlus h-7 w-7`, copy `font-caption text-[13px] text-text-muted` — y solo
añade comportamiento (drag-drop, browse, estados subiendo/error) + el trigger de
galería. La desviación de copy ("…or browse", ahora REAL) y el trigger "Choose
from library" son adiciones funcionales, no rupturas de layout/color/tipografía.
**Pendiente formal:** rehacer la comparación con Pencil/Preview disponibles. No es
bloqueante para el cierre dado el contexto anterior, pero queda anotado.

## Cambios requeridos
Ninguno. Feature APROBADA y marcada `done`.
