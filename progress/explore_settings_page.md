# Exploración — Feature 19 `settings_page` (/settings, frame `VgRWr`)

> Leader, 2026-06-12. Fuente: MCP pencil (`get_screenshot` + `batch_get` de
> `VgRWr`). Ref visual exportada: `progress/design-refs/VgRWr.jpeg` (1440,
> JPEG 2x). El implementer NO tiene MCP pencil: este doc + el JPEG son su
> fuente de verdad de diseño.

## Estructura del frame `VgRWr` (1440×1100, surface-primary, vertical)

1. **Nav** — ref `wcsxw`, TopNav estándar (f3). Sin cambios.
2. **Settings Header** (`uS95y`, padding [48,120,28,120], vertical gap 8):
   "Settings" Playfair (`$font-heading`) 44/700 `$text-primary` + sub
   "Your corner, your rules." Inter (`$font-body`) 15 `$text-secondary`.
3. **Settings Body** (`epPso`, padding [8,120,72,120], horizontal gap 48):
   - **Settings Menu** (`B5fgE`, w260, vertical gap 4). Ítem = frame
     padding [12,16], `$radius-lg`, gap 12: icono lucide 17 + label Inter
     15. Activo (Profile): fill `$accent-secondary`, icono+texto
     `$text-primary`, weight 600. Inactivos: fill transparente, icono
     `$text-muted`, texto `$text-secondary`. Ítems e iconos:
     Profile `user-round`, Account `key-round`, Notifications `bell`,
     Newsletter `mail`, Sign out `log-out`.
   - **Profile Form Card** (`M8HWq`, fill restante): `$surface-card` +
     paper-grain multiply, `$radius-xl`, sombra doble (0/2/4 #00000008 +
     0/12/32 #0000000f = shadow-featured del repo), padding [36,40],
     vertical gap 24:
     - "Public profile" Playfair 24/700.
     - **Avatar Row** (gap 20): ellipse 76 con imagen + stroke `#5B4636`
       1.5 (avatar crayon del repo) + columna gap 8: botón secondary ref
       `jMLFa` 145×42 "Change photo" + hint Geist (`$font-caption`) 12
       `$text-muted` ("Illustrated portraits welcome. PNG or JPG, up to
       2 MB." → ver desviaciones).
     - **Bloques de campo** (vertical gap 8): label MAYÚSCULAS Geist
       12/500 letterSpacing 1 `$text-muted` + field fill `#FFFFFF` con
       outline crayon path stroke `#5B4636` 1.3 (es el
       `CrayonFieldOutline` del repo), padding [12,18], valor Inter 14
       lh 1.5 `$text-primary`:
       - DISPLAY NAME: field `$radius-full` 420×46 ("June Okafor").
       - BIO: field `$radius-lg` 560×84, multilinea (textarea).
       - EMAIL: field `$radius-full` 420×46 ("june@example.com").
     - **Save Row** (padding-top 8, gap 14, center): botón primary ref
       `EyXGJ` 145×42 "Save changes" + "Last saved 2 minutes ago" Geist
       12 `$text-muted`.
4. **Sin Footer en el frame** (mismo caso que f18).

## Realidad del repo (verificada)

- `profiles`: `username` UNIQUE + CHECK 3..39 chars, `name` not null,
  `bio` y `avatar_url` nullables; RLS `profiles_update_own` (update solo
  del propio), `profiles_select_all`. Trigger `updated_at` real.
- `signOut()` ya existe en `src/lib/actions/auth.ts` (f8).
- Patrones reutilizables: `CrayonFieldOutline` (+ prop strokeWidth, f14),
  `auth-text-field`/`auth-password-field` (f8/f9), `CoverImagePicker`
  (selector de `public/images`, f10), `useActionState` + validación
  inline (f8/f10), `Avatar` componente.
- Cambio de password: `supabase.auth.updateUser({ password })` con la
  sesión activa (la f9 ya usa updateUser en el flujo de recovery).
- El avatar del nav sale de `getSessionProfile` → tras update hace falta
  `revalidatePath('/', 'layout')` para que nav y perfil público reflejen.

## Decisiones del leader (mandatos)

1. **Secciones por searchParam** (patrón tabs f18): `/settings` =
   Profile (default), `/settings?section=account` = Account con el form
   de cambio de password. El menú lateral: Profile y Account son
   `<Link>` reales con estado activo según param (`aria-current`);
   **Notifications y Newsletter quedan presentacionales muted** (no hay
   feature detrás; sin links muertos, patrón tabs decorativas);
   **Sign out es acción real** (form → `signOut()` de f8, redirect a
   `/` o `/signin` como ya haga el UserMenu — consistencia).
2. **Bloque USERNAME nuevo**: el frame no lo trae pero el acceptance
   exige editar username con validación de duplicado → añadir bloque
   USERNAME (label + field radius-full 420×46, mismo patrón) entre
   DISPLAY NAME y BIO. Validación inline: requerido, 3-39 (CHECK de la
   DB), formato consistente con el signup f8 (misma regex/normalización
   que ya exista; si no hay, `^[a-z0-9-]+$` lowercase); **duplicado →
   error de validación EN el formulario** (mapear 23505 de Postgres a
   mensaje claro, p. ej. "That username is already taken." — patrón de
   errores inline f8, nunca error crudo).
3. **EMAIL read-only honesto**: el value real de la sesión
   (`auth.users.email`), input `disabled`/`readOnly` con hint corto del
   porqué (cambiar email exige confirmación por correo — fuera del
   acceptance). Nada de simular un campo editable que no persiste.
4. **Avatar = selector de `public/images`** (acceptance): "Change photo"
   abre un picker reutilizando/extendiendo el patrón `CoverImagePicker`
   (f10) en variante avatar (preview circular 76 crayon). **La copy del
   hint del frame ("PNG or JPG, up to 2 MB") es de upload y aquí no hay
   upload** → sustituir por copy honesta de galería (p. ej. "Pick an
   illustrated portrait from the gusblog gallery."). Layout idéntico.
5. **Save changes = Server Action `updateProfile`** con `useActionState`
   (patrón f8/f10): valida inline (name requerido, username regla 2,
   bio opcional), persiste name/username/bio/avatar_url (RLS
   update_own), `revalidatePath('/', 'layout')` y devuelve `savedAt`.
   El caption "Last saved …" pasa a ser REAL: tras guardar muestra el
   relativo (reutiliza `relativeDayLabel`/patrón f17-f18 o "Saved just
   now"); antes de guardar nada o caption neutro — **nunca el fake "2
   minutes ago" del frame**.
6. **Account (password)**: card con el mismo lenguaje (título Playfair
   24, labels UPPER, fields crayon `auth-password-field`, botón primary):
   nueva password + confirmación (min 8 consistente con f8/f9),
   `auth.updateUser({ password })`, éxito con mensaje inline honesto.
   Sin pedir password actual (Supabase no la requiere con sesión activa;
   documentarlo en el informe).
7. **Ruta protegida** `(main)/settings/page.tsx`: cinturón
   `getSessionProfile` → `redirect('/signin')` (+ middleware f8 si ya
   cubre `/settings`; verificar). Footer heredado de `(main)` —
   desviación aceptada (patrón f18).
8. **Entrada a /settings**: verificar que el UserMenu (f8) ya enlaza a
   `/settings`; si no, añadir el link (cambio mínimo justificado).
9. **Tests**: RTL de page/menú/forms (estados de error inline, disabled
   honesto del email); int tests de `updateProfile` (persiste propio,
   username duplicado → error mapeado, RLS: jamás el perfil de otro);
   E2E `e2e/settings.spec.ts`: anónimo → /signin; editar
   name/username/bio/avatar → persiste y **se refleja en el nav y en
   `/author/[nuevo-username]`** (acceptance); username duplicado (contra
   uno del seed, p. ej. `mayalinde`) → error inline sin perder lo
   tecleado; cambio de password → sign out → **re-login con la nueva**
   (acceptance). Usuario e2e desechable por run, re-ejecutable SIN
   db:reset.

## Riesgos / focos del review

- `updateProfile` jamás debe poder tocar otro perfil (RLS + sin aceptar
  ids del cliente: siempre `auth.uid()` de la sesión).
- Username duplicado: carrera entre validación y unique → el mapeo de
  23505 debe cubrir el caso aunque la pre-validación pase.
- Tras cambiar username, `/author/[viejo]` → 404 honesto (aceptado; es
  el comportamiento correcto de un slug que ya no existe).
- El nav debe reflejar avatar/nombre nuevos sin recargar a mano
  (revalidate de layout).
- Password nueva: el E2E debe probar el re-login REAL (signin con la
  nueva pasa, no basta con el mensaje de éxito).
- Re-ejecutabilidad: el usuario e2e cambia su propio username/password —
  generar credenciales nuevas por run para no acumular estado.
