# Review — feature 19 `settings_page`

**Veredicto:** APPROVED

> Reviewer, 2026-06-12. Worktree `suspicious-bhaskara-67f831`. Dev de :3000
> (sirve ESTE worktree, verificado por `lsof` → cwd) reutilizado en solo
> lectura con usuarios desechables; no se tocó el servidor del usuario.

## Verificación ejecutada (números, no afirmaciones)

- `./init.sh` → **verde** (lint neostandard, typecheck estricto, cero hex
  fuera de globals.css, **85 files / 447 unit tests**).
- `./init.sh --full` → **exit 0**: Supabase local arriba, `test:int`
  **27 files / 110 tests** verdes, build de producción OK, **E2E 46 passed /
  20 skipped / 0 failed** (f18 cerró con 42/18 → los +4/+2 son exactamente
  `e2e/settings.spec.ts`; cero regresiones en auth f8/f9, dashboard f18 ni
  el resto).
- `pnpm test:int` **re-ejecutado TRAS los e2e, SIN db:reset** → 27/110
  verdes (usuarios desechables por run: la suite no acumula estado).
- psql (54322) — auditoría directa:
  - Policies de `profiles`: `profiles_update_own` = `(select auth.uid()) = id`,
    `profiles_select_all`, `profiles_insert_own`; CHECK `char_length 3..39`
    y `UNIQUE (username)` presentes.
  - Filas de los usuarios e2e (`e2e-settler-*`): name/username/bio/avatar_url
    cambiados DE VERDAD en la DB (3 runs verificados, cada uno con su tag).
  - Seed intacto: `mayalinde` conserva su fila tras los tests de duplicado.
- Slug viejo → 404 honesto: `curl /author/<inexistente>` → **404**.

## Focos de riesgo del explore (auditados uno a uno)

1. **`updateProfile` jamás toca otro perfil** — `settings.ts:38-41`: el id
   sale SIEMPRE de `supabase.auth.getUser()` (sin sesión → redirect
   /signin); ningún id viaja del cliente. `settings-core.ts` documenta el
   doble cinturón y `settings-core.int.test.ts` lo prueba con clientes
   reales: perfil ajeno → 0 filas → `not_found` (fila intacta verificada),
   anon → `not_found`.
2. **Username duplicado** — 23505 mapeado en `settings-core.ts:18,38` (cubre
   la carrera aunque la pre-validación pase); la action lo convierte en
   `fieldErrors.username` = "That username is already taken." Probado contra
   `mayalinde` del seed en int (DB intacta) y en e2e (error inline, **sin
   perder lo tecleado** — campos controlados por el reset de React 19,
   `profile-settings-form.tsx:15-16,27-30` + unit test línea 90).
3. **Password** — `auth.updateUser({ password })` real, min 8 + confirmación
   consistentes con f8/f9, `same_password` mapeado. El e2e hace el ciclo
   completo: mismatch inline → cambio OK → sign out real → la VIEJA falla
   ("don't match our records") → **re-login REAL con la nueva** asertado por
   URL `/` + avatar de sesión en el nav (login completo, no un mensaje).
4. **Persistencia y reflejo** — `revalidatePath('/', 'layout')` tras el
   update (`settings.ts:59`); el e2e verifica nav actualizado (nombre +
   `src=/generated-…/` del avatar) SIN reload, `/author/[nuevo]` con nombre
   y bio, y persistencia tras recargar /settings. psql confirma las filas.
   `/author/[viejo]` → 404 honesto (curl).
5. **Honestidad** — EMAIL disabled con el email real de `auth.users`
   (`get-settings-profile.ts:20`) + hint del porqué; "Last saved just now"
   SOLO si `state.savedAt !== null` (real, verificado en unit + e2e + mis
   capturas — nada del fake "2 minutes ago"); Notifications/Newsletter son
   `<div>` presentacionales muted (sin links muertos); Sign out = form →
   `signOut()` real (el e2e lo usa y la sesión muere de verdad).
6. **Avatar picker** — dialog accesible (`role=dialog`, `aria-haspopup/`
   `expanded`, `aria-pressed` en el elegido, labels por retrato), preview
   circular 76 con stroke crayon (o monograma si null), persiste
   `avatar_url` (int + e2e + psql). Solo lista `generated-*.png` (unit test
   de page lo verifica y excluye paper-grain).
7. **Casos borde** — anónimo → /signin (middleware f8 — `/settings` está en
   `PROTECTED_PREFIXES` — + cinturón en page, e2e ambos viewports); bio
   vacía → null permitido; mayúsculas se normalizan a lowercase; caracteres
   inválidos y 3..39 → error inline (unit tests de bordes 3 y 39 incluidos).

## Checkpoints

- C1: [x] (arnés completo, `./init.sh` exit 0)
- C2: [x] (solo f19 `in_progress`; current.md describe la sesión activa)
- C3: [x] (capas respetadas: ui sin fetching — los forms solo importan la
  action, patrón f8/f10; queries/actions en lib; cero hex; sin supabase-js
  directo; lockfile único pnpm; `ejemplo-harness-subagentes-main/` intacto;
  sin console.log ni TODOs en lo nuevo)
- C4: [x] (test colocado junto a cada componente/util nuevo — 9 archivos
  +46 unit; lint/typecheck limpios; e2e presente y `./init.sh --full` verde
  ejecutado por el reviewer; veredicto visual abajo)
- C5: [x] (sin archivos temporales nuevos — los míos en /tmp, borrados;
  history.md y el `done` los cierra el leader tras este review)

## Fidelidad visual (frame VgRWr @1440)

**APROBADA**

- Frame comparado: Settings (`VgRWr`, ref `progress/design-refs/VgRWr.jpeg`).
- Capturas PROPIAS (usuario desechable, dev :3000 solo lectura):
  `progress/design-refs/review-f19-settings.png` (Profile @1.5x, con avatar
  + bio guardados y "Last saved just now" real), `review-f19-settings-account.png`
  (Account) y `review-f19-avatar-picker.png` (dialog del selector abierto).
- Estructura calcada: Nav → header ("Settings" Playfair 44 + "Your corner,
  your rules." secondary) → menú 260 (ítem activo con fill accent-secondary
  e icono/texto primary 600; inactivos icono muted + texto secondary; los 5
  ítems con los iconos lucide del frame) → card surface-card + paper-grain
  + radius-xl + shadow-featured padding [36,40] con "Public profile"
  Playfair 24, avatar row (ellipse 76 crayon + "Change photo" secondary
  145×42 + hint Geist 12 muted), labels UPPER Geist 12/500 tracking 1,
  fields blancos con CrayonFieldOutline (input 420×46 radius-full, BIO
  560×84 radius-lg), save row (primary 145×42 + caption muted).
- Desviaciones: SOLO las mandatadas en el explore — bloque USERNAME nuevo
  (decisión 2), EMAIL read-only con hint (decisión 3), copy de galería en
  el hint del avatar (decisión 4), "Last saved" real solo tras guardar
  (decisión 5), Footer heredado de (main) (patrón f18), sección Account
  nueva con el mismo lenguaje (decisión 6). El badge circular abajo-izquierda
  de las capturas es el overlay de Next dev, no parte de la app.
  **Ninguna desviación no documentada.**

## Cambios requeridos

Ninguno.

## Notas menores (no bloqueantes, para futuras features)

1. **Usernames heredados del trigger vs la regla nueva**: `handle_new_user`
   deriva el username del local-part del email (`split_part(email,'@',1)`),
   que puede traer `.`, `+` o `_` (p. ej. gmail). Esos caracteres violan el
   nuevo `USERNAME_PATTERN` de la f19, así que ese usuario NO puede guardar
   ni siquiera la bio sin corregir antes su username (verificado live:
   error inline claro "Usernames can only use lowercase letters, numbers
   and hyphens.", recuperable en el mismo form; el seed está 100% limpio —
   psql: cero filas violando el patrón fuera de usuarios de test). Es
   consecuencia directa de la decisión vinculante 2 del explore y el error
   es honesto, pero recomiendo a futuro normalizar la derivación en el
   trigger (reemplazar `[^a-z0-9-]` por `-`) para que el username inicial
   ya nazca válido.
2. **`avatar` no se valida server-side contra la galería**: cualquier string
   persiste en `avatar_url` (mismo precedente que `cover` en posts.ts, f10).
   Con RLS y validación de longitud no es explotable contra otros, pero un
   valor arbitrario (URL externa) rompería el render de `next/image` del
   propio perfil. Si se toca esta action en el futuro, validar contra el
   listado de `public/images`.
3. El `role='alert'` vacío que aparece junto al error inline es el
   route-announcer de Next, no un bug del form.
