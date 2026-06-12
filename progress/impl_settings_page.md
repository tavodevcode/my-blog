# Implementación — Feature 19 `settings_page` (/settings, frame `VgRWr`)

> Implementer, 2026-06-12. Fuente de diseño: `progress/explore_settings_page.md`
> + `progress/design-refs/VgRWr.jpeg` (sin MCP pencil en esta sesión).

## Archivos creados

| Archivo | Qué hace |
|---|---|
| `src/lib/settings-section.ts` (+ test) | `parseSettingsSection`: secciones por `?section=` (decisión 1). `account` → Account; cualquier otra cosa → `profile` (sin secciones fantasma). |
| `src/lib/profile-fields.ts` (+ test) | Lectura/validación pura de los campos del perfil: name requerido; username normalizado a lowercase, 3–39 (CHECK de la DB) y `^[a-z0-9-]+$` (decisión 2 — el repo no tenía regla previa: el trigger de signup deriva el username del email); bio/avatar vacíos → null (columnas nullables). |
| `src/lib/actions/settings-core.ts` (+ `.int.test.ts`) | `updateProfileRow`: update de profiles con id SIEMPRE de la sesión; mapea `23505` → `duplicate_username` (cubre la carrera que la pre-validación no ve); 0 filas (RLS) → `not_found`. Patrón posts-core/engagement-core para int tests sin mocks. |
| `src/lib/actions/settings.ts` | Server Actions `updateProfile` (valida inline → `fieldErrors`, persiste, `revalidatePath('/', 'layout')` para nav+perfil público, devuelve `savedAt` real — decisión 5) y `changePassword` (min 8 + match, `auth.updateUser({ password })`, éxito inline con `updatedAt`; mapea `same_password`). |
| `src/lib/queries/get-settings-profile.ts` (+ `.int.test.ts`) | Perfil editable completo (incluye `bio`) + `email` de `auth.users` para el campo EMAIL read-only. |
| `src/components/ui/settings-text-field.tsx` (+ test) | Bloque de campo del frame: label UPPER Geist 12/500 tracking 1 muted + field blanco con `CrayonFieldOutline` 1.3 (input 420×46 radius-full / textarea 560×84 radius-lg). Soporta modo CONTROLADO (React 19 resetea no-controlados tras la action — mismo porqué documentado en write-editor f10), `disabled` honesto, `hint` y `error` inline (pill accent-secondary del repo) con `aria-describedby`. |
| `src/components/ui/settings-password-field.tsx` (+ test) | Variante password con el eye toggle accesible de f8 (no reutiliza `auth-password-field`: aquel fija 360px/icono/label sr-only). |
| `src/components/ui/settings-menu.tsx` (+ test) | Menú B5fgE: Profile/Account links reales con `aria-current` + fill accent-secondary en el activo; Notifications/Newsletter presentacionales muted (decisión 1); Sign out = form → `signOut()` de f8. |
| `src/components/ui/avatar-picker.tsx` (+ test) | Avatar Row: ellipse 76 crayon (o monograma si avatar null) + botón secondary "Change photo" 145×42 + hint honesto de galería (decisión 4: la copy de upload del frame se sustituye — aquí no hay upload). Selector dialog accesible de `public/images` (patrón CoverImagePicker f10, variante circular, `aria-pressed` en el elegido). |
| `src/components/ui/profile-settings-form.tsx` (+ test) | Card Public profile: avatar row + DISPLAY NAME / **USERNAME (bloque nuevo, decisión 2)** / BIO / EMAIL + save row. Campos controlados (el error de duplicado no pierde lo tecleado). EMAIL disabled con hint del porqué (decisión 3). Caption "Last saved just now" REAL solo tras guardar (decisión 5; nada del fake "2 minutes ago"). |
| `src/components/ui/account-settings-form.tsx` (+ test) | Card Account (decisión 6): título Playfair 24, NEW PASSWORD + CONFIRM, botón primary, éxito inline. Campos no controlados a propósito (el reset post-éxito deja el form limpio). |
| `src/app/(main)/settings/page.tsx` (+ test) | Header [48,120,28] gap 8 ("Settings" 44 Playfair + "Your corner, your rules." 15 secondary) + body [8,120,72] gap 48 (menú 260 + card surface-card/paper-grain/radius-xl/shadow-featured padding [36,40]). Cinturón `getSettingsProfile` → `redirect('/signin')` (middleware f8 ya cubre `/settings`, verificado en `PROTECTED_PREFIXES`). Avatares = `generated-*.png` listados server-side (igual que /write). |
| `e2e/settings.spec.ts` | Ver verificación. |

## Archivos modificados

- `src/components/layout/user-menu.tsx` (+ test): item **Settings** (link a
  `/settings`) añadido al menú del avatar, antes de Sign out (decisión 8: no
  existía entrada). Cambio mínimo; tests de UserMenu actualizados (2 items).
- `progress/current.md`: bitácora.

## Decisiones / desviaciones documentadas

1. Todas las DECISIONES VINCULANTES 1–9 del explore aplicadas sin desvíos.
2. `changePassword` NO pide la password actual: `auth.updateUser` con sesión
   activa no la requiere (igual que el flujo recovery f9). Documentado aquí
   tal como exige la decisión 6.
3. Hint bajo USERNAME ("Your public address: gusblog.dev/author/…"): copy
   nueva mínima para explicar el efecto del cambio (el slug público); el
   frame no trae el bloque, así que no hay referencia que violar.
4. El item Settings del UserMenu cierra el menú al navegar (`onClick`).
5. E2E: tras un error de signin, React 19 resetea el form (no controlado) —
   el re-login rellena email Y password de nuevo (comentado en el spec).
6. Sin dependencias nuevas.

## Verificación (números)

- `./init.sh` → **verde** (lint, typecheck, hex-check, **85 files / 447
  unit tests**; antes 76/401 → +9 files / +46 tests de la f19).
- `pnpm test:int` → **27 files / 110 tests verdes** (incluye los nuevos
  `settings-core.int` — persiste propio visible como anon, duplicado →
  `duplicate_username` con el seed intacto, RLS not_found sobre perfil
  ajeno y como anon — y `get-settings-profile.int`).
- `pnpm e2e settings.spec.ts` → **4 passed / 2 skipped** (mobile de los
  flujos: responsive llega en f21). Cubre: anónimo → /signin; entrada por
  el UserMenu; editar name/username/bio/avatar → "Last saved just now" +
  **nav actualizado sin reload** (revalidate layout) + **/author/[nuevo]**
  con nombre y bio + persistencia tras reload; duplicado vs `mayalinde` →
  error inline **sin perder lo tecleado** y sin tocar la DB; password:
  mismatch inline → cambio OK → sign out real → la VIEJA falla → **re-login
  real con la NUEVA** y sesión en el nav.
- `pnpm e2e` (suite completa) → **46 passed / 20 skipped**, cero
  regresiones.
- `pnpm test:int` **re-ejecutado tras los e2e, sin reset** → verde
  (usuarios e2e desechables por run, con username/password únicos: no
  acumulan estado).
- Re-run final de `settings.spec.ts` tras el fix de lint → 4 passed.

## Fidelidad visual (vs `progress/design-refs/VgRWr.jpeg`)

Capturas reales (usuario desechable con sesión, full-page 1440, contra el
dev de :3000 reutilizado en solo lectura — patrón f16-f18, sin tocar el
servidor del usuario):

- `progress/design-refs/impl-f19-settings.png` (Profile, default)
- `progress/design-refs/impl-f19-settings-account.png` (Account)

- Estructura idéntica: Nav → header ("Settings" Playfair 44 + sub
  secondary) → menú 260 (Profile activo con fill accent-secondary, ítems
  inactivos muted/secondary, Sign out) → card surface-card + paper-grain +
  shadow-featured con "Public profile", avatar row (ellipse crayon +
  Change photo secondary + hint), campos crayon blancos con labels UPPER
  muted, save row (primary + caption muted).
- Tokens token a token: accent-secondary (item activo), surface-card,
  text-muted/secondary/primary, radius-full/lg/xl, crayon en botones y
  fields. Cero hex nuevos.
- Desviaciones esperadas y mandatadas: bloque USERNAME extra (decisión 2),
  hints bajo USERNAME/EMAIL (decisiones 2-3), copy de galería en el hint
  del avatar (decisión 4), caption "Last saved just now" solo tras guardar
  (decisión 5), Footer heredado de (main) (patrón f18, el frame corta).

Pendiente del reviewer: `./init.sh --full` + captura propia + veredicto.
