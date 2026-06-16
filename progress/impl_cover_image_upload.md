# Feature 42 — cover_image_upload

Upload real de cover image a **Supabase Storage** (drag-and-drop + browse),
manteniendo la galería de `public/images/` como alternativa.

## Resumen de verificación

- `./init.sh` → **verde** (lint neostandard, typecheck, **727 unit** [+14], cero hex).
- `pnpm test:int` → **verde** (**150** [+5]) contra el stack local real.
- `pnpm build` → **OK**.
- e2e de la feature (`cover-upload.spec.ts`, `--workers=2`) → **verde y determinista**
  (2 desktop; mobile-skip por la sidebar Story settings, igual que `write.spec`).
- `./init.sh --full` → 110 e2e passed + **1 fallo AJENO y determinista**
  (`a11y-seo.spec.ts:21`, deuda preexistente f28: foco al `<h1>` tras View
  Transition). **No tocado, fuera de scope.** Mi feature **no añade fallos nuevos**.

## Archivos

### Nuevos
- `supabase/migrations/20260616140000_cover_image_upload.sql` — bucket + policies.
- `src/lib/storage/cover-upload.ts` — helper (validación pura + `uploadCover`).
- `src/lib/storage/cover-upload.test.ts` — unit del helper (validación, path).
- `src/lib/storage/cover-storage.int.test.ts` — int RLS del bucket (stack local).
- `e2e/cover-upload.spec.ts` — e2e del flujo (browse → publish → render en /post).

### Modificados
- `src/components/ui/cover-image-picker.tsx` — dropzone funcional (drag-drop +
  browse) + galería tras "Choose from library"; recibe `uid`.
- `src/components/ui/cover-image-picker.test.tsx` — tests adaptados a la nueva UI.
- `src/components/ui/write-editor.tsx` — prop `userId`, lo pasa al picker.
- `src/components/ui/write-editor.test.tsx` — `userId` + galería por su nuevo trigger.
- `src/app/(editor)/write/page.tsx` — pasa `profile.id` como `userId`.
- `src/app/(editor)/write/page.test.tsx` — mock de `@/lib/supabase/client` + trigger.
- `next.config.ts` — `images.remotePatterns` para el host de Storage.
- `e2e/write.spec.ts` y `e2e/a11y-seo.spec.ts` — la galería ahora se abre con
  "Choose from library" (adaptación a mi cambio de UI, no scope ajeno).

## 1) Bucket + RLS (migración `20260616140000`)

Migración aditiva (archivo nuevo, no toca migraciones previas ni `public.posts`).
`pnpm db:reset` la aplica limpia (verificado).

- `insert into storage.buckets (id, name, public) values ('covers','covers', true)
  on conflict (id) do nothing;` → lectura **pública** del objeto.
- Policies en `storage.objects` (mismo espíritu RLS del repo, `auth.uid()`
  envuelto en `(select …)`):
  - `covers_read_public` — `select` para `anon, authenticated` con
    `bucket_id = 'covers'` (servir el cover sin sesión, cards + artículo).
  - `covers_insert_own_folder` — `insert` solo `authenticated` con
    `bucket_id='covers' and (storage.foldername(name))[1] = (select auth.uid())::text`
    (carpeta `covers/<uid>/…`).
  - `covers_update_own_folder` / `covers_delete_own_folder` — mismas con `using`/`with check`.
- **`config.toml` no necesita cambios**: `[storage] enabled` ya viene activo
  (`file_size_limit = 50MiB`). El límite por-cover (5 MB) se valida en cliente.

**RLS verificada (int):** dueño escribe en su carpeta (OK), intruso en carpeta
ajena (insert **DENEGADO** + objeto no existe), anon no sube nada, lectura
pública sirve el objeto (HTTP 200, `content-type: image/png`), intruso no puede
borrar el cover de otro (sigue accesible 200).

## 2) Upload — decisión cliente vs Server Action

**Elegido: subida CLIENT-SIDE** con el cliente `@supabase/ssr` del navegador
(`src/lib/supabase/client.ts`, `createClient()`). Razones:

- El archivo **no pasa por el servidor de Next** → sin límites de body de Server
  Actions ni doble salto (cliente→server→storage).
- La **RLS del bucket es la barrera dura**: un usuario solo puede escribir en
  `covers/<uid>/…`; el cliente no es punto de confianza.
- El cover ya se persiste como string en el hidden `name='cover'` → `posts.ts`
  guarda la URL pública **sin cambios** (soporta ruta de galería `/images/…` y
  URL de storage indistintamente).
- **Ningún componente importa `@supabase/supabase-js` directo** — se usa el
  cliente `@supabase/ssr`. 4 capas respetadas: lógica pura en `lib/storage`,
  cliente en `lib/supabase`, UI en `components/ui`.

`src/lib/storage/cover-upload.ts`:
- `validateCoverFile` (PURA, testeable sin red): tipo en {png, jpeg, webp},
  tamaño ≤ 5 MB, no vacío; mensajes inline (no stack traces).
- `buildCoverPath(uid, name, type)` → `covers/<uid>/<slug>-<rand>.<ext>`; la
  extensión se deriva del MIME (no del nombre), `<uid>` es el primer segmento
  que la RLS exige; sufijo aleatorio evita colisiones.
- `uploadCover(client, uid, file)` → valida, sube (`upsert:false`), devuelve
  `{ ok, publicUrl }` vía `getPublicUrl(path).data.publicUrl`.

`cover-image-picker.tsx`:
- **Dropzone real**: `onDragOver/Leave/Drop` (drag-and-drop) + clic abre el
  `<input type=file accept=png,jpeg,webp>` (browse, `sr-only`). Estados
  **subiendo** (spinner + "Uploading…") y **error** (`role=alert`).
- Drag-over resalta el borde a `border-accent-primary` (token).
- **Galería conservada**: botón "Choose from library" abre el dialog modal de
  ilustraciones de `public/images/` (focus trap A-004/AA-005 intacto).
- Al terminar, `onChange(publicUrl)` → mismo flujo que la galería.
- **Fidelidad Mkyd0 preservada**: dimensiones (`h-[180px]`/`max-md:h-[120px]`),
  `border-[1.5px]`, `bg-surface-card`, `rounded-xl`, ImagePlus `h-7 w-7`, copy
  `font-caption text-[13px] text-text-muted`. El copy "drag and drop or browse"
  ahora es REAL (antes era engañoso).

## 3) next/image (`next.config.ts`)

`images.remotePatterns` para el host de Storage con path
`/storage/v1/object/public/**`:
- **Local**: `http://127.0.0.1:54321`.
- **Prod**: derivado de `NEXT_PUBLIC_SUPABASE_URL` (host/protocolo del env) si
  está definido y no es local — el mismo build sirve cualquier proyecto sin
  hardcodear el ref. URL inválida en el entorno → se ignora (queda el local).

Verificado e2e: el cover subido se renderiza vía `next/image`
(`/_next/image?url=…127.0.0.1:54321/storage/v1/object/public/covers/<uid>/<file>.png`)
tanto en el editor como en el hero del artículo `/post/[slug]`.

## Tests

- **unit** (`cover-upload.test.ts`): tipo aceptado/rechazado (gif, pdf), límite
  5 MB (justo y +1), vacío, path en carpeta del usuario, extensión por MIME,
  unicidad, fallback "cover", `COVER_ACCEPT_ATTR`.
- **unit** (`cover-image-picker.test.tsx`): dropzone + copy, input file con
  accept, galería tras "Choose from library", drop de gif → error + sin
  onChange, resaltado drag-over, focus trap del dialog.
- **int** (`cover-storage.int.test.ts`, stack local, sin mocks): las 5 pruebas
  de RLS descritas arriba con binario PNG real; limpieza con service_role.
- **e2e** (`cover-upload.spec.ts`, `--workers=2`): signin → `/write` →
  `setInputFiles` PNG → cover de Storage en el editor → tag → Publish →
  `/post/[slug]` con el cover de Storage (path exacto del run); + drop de gif →
  error inline, sin cover. Determinista en re-ejecuciones (path único por run).

## Restricciones cumplidas

- Solo **pnpm**. Migración **aditiva**. **Cero hex** fuera de `globals.css`
  (drag-over usa el token `accent-primary`). TS estricto, **neostandard limpio**.
  4 capas; ningún componente importa `@supabase/supabase-js` directo. Sin
  secrets hardcodeados (config local determinista ya existente). **713 → 727**
  unit, sin romper los previos.

## Limitación documentada (fidelidad visual)

Las herramientas MCP `pencil` (`get_editor_state`, `batch_get`, `get_screenshot`)
**no estaban disponibles** en esta sesión de implementer (el tool no se resolvió).
El frame `Mkyd0` (`/write`) ya estaba implementado y aprobado en las features 10
y 21 (done); este cambio **no reinventa UI**: mantiene byte a byte las clases de
dimensión, tokens y copy del dropzone, y solo añade comportamiento (drag-drop,
browse, estados). El reviewer debería ejecutar el protocolo de fidelidad visual
con Pencil/Preview disponibles para cerrar este punto formalmente.
