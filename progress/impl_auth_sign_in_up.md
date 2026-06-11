# Implementación — Feature 8: auth_sign_in_up

> Implementer, 2026-06-11. Fuente del diseño: `progress/explore_auth_sign_in_up.md`
> + `progress/design-refs/WLzu1.jpeg` (Sign In) y `c5vZ7X.jpeg` (Create Account).

## Archivos nuevos

| Archivo | Qué es |
|---|---|
| `src/app/(auth)/signin/page.tsx` (+ test) | Pantalla Sign In fiel a WLzu1 |
| `src/app/(auth)/signup/page.tsx` (+ test) | Pantalla Create Account fiel a c5vZ7X |
| `src/components/ui/auth-illustration-panel.tsx` | Panel izq 620: story plate 440×480 -2deg (crayon + sombra), cita Playfair 21 itálica, caption Geist 12, 4 sparkles `aria-hidden` |
| `src/components/ui/auth-form-panel.tsx` | Panel form: logo crayon 36 + gusblog Playfair 26/700, heading 34/700 + sub Inter 14, toggle 360×44 (navegación real /signin↔/signup, `aria-current`), divider "or", Google secondary deshabilitado honesto con `title`, legal Geist 11 |
| `src/components/ui/crayon-field-outline.tsx` | Outline crayon compartido (path 320×44 del .pen, stroke 1.3) para toggle + campos |
| `src/components/ui/auth-text-field.tsx` | Campo 360×46 blanco radius-full, icono lucide 16, label sr-only |
| `src/components/ui/auth-password-field.tsx` | Campo password con eye toggle funcional (`aria-pressed`, label estable "Show password", Eye/EyeOff) |
| `src/components/ui/signin-form.tsx` (+ test) | useActionState(signIn): email + password + Forgot Row → `/reset-password` + submit 360×42 + error inline |
| `src/components/ui/signup-form.tsx` (+ test) | useActionState(signUp): name + email + password + Password Hint Row (sparkles 12 + Geist 12) + submit |
| `src/lib/actions/auth.ts` | Server Actions `signIn` / `signUp` / `signOut` |
| `src/lib/queries/get-session-profile.ts` (+ int test) | Profile de la sesión para el chrome (getUser + profiles por id) |
| `src/components/layout/user-menu.tsx` (+ test) | Avatar del nav como botón con menú accesible mínimo (Sign out) |
| `e2e/auth.spec.ts` | E2E del flujo completo |

## Archivos modificados

- `src/components/layout/top-nav.tsx`: con sesión renderiza `UserMenu` en vez
  del Avatar suelto; `TopNavUser.avatarUrl` pasa a `string | null` (los
  recién registrados no tienen avatar). Test extendido (botón con
  `aria-haspopup='menu'`).
- `src/app/(main)/layout.tsx`: ahora async; lee la sesión server-side
  (`createClient` + `getSessionProfile`) y pasa `{name, avatarUrl}` al nav.
  Test reescrito con mocks de cliente/query (patrón async RSC).
- `src/lib/supabase/middleware.ts`: `updateSession` ahora protege rutas:
  sin sesión `/write|/library|/dashboard|/settings(/**)` → 307 a `/signin`
  (ANTES del 404: las rutas llegan en f10/17-19); con sesión `/signin` y
  `/signup` → `/` (opcional barato del explore: implementado). Las
  redirecciones copian las cookies de la respuesta original (patrón oficial
  @supabase/ssr).
- `src/lib/supabase/middleware.int.test.ts`: +4 tests (protegidas → /signin
  sin sesión; protegida pasa con sesión; /signin|/signup → / con sesión;
  /signin|/signup limpias sin sesión). Los 3 tests previos intactos y verdes.

## Decisiones de diseño

1. **Error inline**: no hay token de error en el .pen → pill sobria
   `bg-accent-secondary` + texto `text-text-primary`, Geist 12, radius-full,
   width 360, `role='alert'`, dentro del form encima de los campos. Mensaje
   único para credenciales malas (no filtra si el email existe).
2. **Validación signup**: password ≥ 8 server-side, coherente con el hint
   del diseño. `user_already_exists` mapeado a mensaje amable.
3. **signUp pasa `options.data.name`**: contrato del trigger
   `handle_new_user` (username = parte local del email, anti-colisión).
   Con autoconfirm local (`enable_confirmations = false` verificado en
   `supabase/config.toml`) el signup deja sesión iniciada → redirect a `/`.
4. **Signout**: el avatar del nav es un botón (visualmente idéntico en
   reposo: avatar 36 stroke crayon) con menú accesible mínimo
   (`aria-haspopup/expanded`, `role=menu/menuitem`, Escape y click fuera
   cierran) cuyo único item dispara la Server Action `signOut`. Para
   usuarios sin avatar: monograma sobre `accent-secondary` con stroke crayon.
5. **Google**: botón secondary deshabilitado honesto con
   `title='Google sign-in is not available yet'` (OAuth fuera del
   acceptance y del backlog; patrón Subscribe/Follow).
6. **Crayon outline compartido** (`crayon-field-outline.tsx`) para toggle y
   los 5 campos: misma geometry del Search Pill/Email Input del .pen.
7. **Éxito de signin/signup/signout**: `revalidatePath('/', 'layout')` +
   `redirect('/')` para que el chrome refleje la sesión al instante.
8. **E2E**: email único `e2e+<timestamp>@test.local` por run. Los dos tests
   con formularios hacen `test.skip(isMobile)` (las pantallas auth
   responsive llegan en la f21, mismo precedente que la f7); el test de
   redirección de ruta protegida corre en ambos projects.

## Verificación

- `./init.sh` → **verde** (22 files / **121 unit tests**, lint y typecheck
  limpios, cero hex fuera de globals.css).
- `pnpm test:int` → **verde** (13 files / **53 tests**, incluye la query
  nueva y la protección del middleware; los 3 tests previos del middleware
  no se rompieron).
- `pnpm e2e` (suite completa, stack arriba) → **11 passed, 3 skipped
  (mobile documentados)**, incluye `e2e/auth.spec.ts`:
  signup → avatar+Write → signout → signin → avatar; credenciales malas →
  error inline; `/write` sin sesión → `/signin` (desktop y mobile).

## Comparación visual (1440×900)

Capturas reales en `progress/design-refs/impl-f8-signin.png` y
`impl-f8-signup.png` (tomadas con `playwright screenshot` contra `pnpm dev`),
comparadas lado a lado con `WLzu1.jpeg` y `c5vZ7X.jpeg`:

- **Composición**: dos paneles (ilustración 620 / form centrado), sin nav ni
  footer — coincide en ambas pantallas.
- **Panel izquierdo**: story plate rotada -2° con stroke crayon y sombra,
  misma imagen en ambas; cita Playfair itálica centrada en 2 líneas y
  caption Geist debajo — coincide. Sparkles accent presentes en las 4
  posiciones del frame.
- **Panel derecho**: orden idéntico (logo, heading, sub, toggle con segmento
  activo accent-primary, campos blancos con outline crayon e iconos muted,
  forgot a la derecha solo en Sign In / hint row solo en Signup, submit
  primary, divider "or", Google secondary, legal) — coincide.
- **Tipografías y tokens**: Playfair en heading/cita/logo, Inter en campos y
  toggle, Geist en captions/legal; colores token a token — coincide.
- **Desviaciones**: ninguna evidente de layout, color o tipografía. El eye
  del password es funcional (toggle) en vez de decorativo — decisión del
  explore.

Pendiente del reviewer: `./init.sh --full` + sus propias capturas
(`review-f8-signin.png`, `review-f8-signup.png`).

## Ronda 2 — fixes del review

> Implementer, 2026-06-11. Aplica los 2 cambios requeridos de
> `progress/review_auth_sign_in_up.md` con la solución elegida por el leader.

### Cambio 1 (bloqueante): re-ejecutabilidad de `seed.int.test.ts`

Opción **(a)** del review: las aserciones de profiles se acotan a los
perfiles del seed. En `src/lib/supabase/seed.int.test.ts`:

- Nueva constante `SEED_USERNAMES` con los 6 usernames deterministas de
  `supabase/seed.sql` (`mayalinde`, `eliasvera`, `junokade`, `irisokafor`,
  `tomasrey`, `saralowe`), con comentario que declara la intención (los
  usuarios `e2e+*@test.local` de `pnpm e2e` no tienen avatar y la suite
  debe seguir verde sin `db:reset`).
- La query filtra `.in('username', SEED_USERNAMES)` y el conteo pasa de
  `>= 6` sobre todos los profiles a **igualdad exacta** sobre el
  subconjunto del seed (`toHaveLength(6)`): más estricto que antes y
  inmune a usuarios creados por e2e.
- Sin tocar `init.sh` ni añadir cleanup al E2E (decisión del leader). Los
  demás tests del archivo no necesitaban acotación: los usuarios e2e no
  crean posts/topics/claps.

### Cambio 2 (C4): tests colocados para los 5 componentes auth

20 tests RTL nuevos (queries por rol/label, neostandard):

| Test nuevo | Qué cubre |
|---|---|
| `crayon-field-outline.test.tsx` | svg decorativo `aria-hidden` + `pointer-events-none`; viewBox 320×44 con `preserveAspectRatio='none'`; stroke `currentColor`/1.3 vía token `text-crayon` (cero hex) |
| `auth-text-field.test.tsx` | label sr-only asociado al input; defaults (text, opcional); props `type`/`autoComplete`/`required`; icono `aria-hidden` muted; geometry 360×46; slot `trailing` |
| `auth-password-field.test.tsx` | arranca `type=password` requerido; eye toggle alterna `password↔text` con `aria-pressed` y label estable "Show password"; `name` default `password` y sustituible |
| `auth-illustration-panel.test.tsx` | cita y caption por props (Playfair itálica / Geist muted); plate decorativa `alt=''` rotada -2° con `border-crayon`+`shadow-crayon`; 4 sparkles `aria-hidden`; aside 620 fijo |
| `auth-form-panel.test.tsx` | h1 + subheading + children; toggle = nav "Authentication" con links reales `/signin`/`/signup`, `aria-current` y estilos del segmento activo (ambos estados); Google disabled con `title` y label por props; marca + legal |

No se documentó excepción en `docs/conventions.md`: la convención se cumple.

### Verificación de re-ejecutabilidad (criterio del reviewer)

Secuencia ejecutada en orden, sin resets intermedios tras el paso 2:

1. `pnpm db:reset` → línea base limpia (migración + seed OK).
2. `./init.sh --full` → **VERDE** (27 files / **141 unit tests**, lint y
   typecheck limpios, cero hex, int verdes, build OK, e2e 11 passed /
   3 skipped mobile documentados).
3. `pnpm e2e` otra vez (crea usuarios `e2e+<ts>@test.local` nuevos; con el
   e2e del --full ya son ≥2 runs acumulados) → 11 passed / 3 skipped.
   **Inmediatamente después**, `pnpm test:int` **sin reset** →
   **VERDE: 13 files / 53 tests** (antes del fix este paso era ROJO en
   `seed.int.test.ts:21`).
4. `./init.sh` final → **VERDE** (141 unit).
5. `pgrep -fl 'next dev|next-server|playwright'` → sin procesos huérfanos
   (ningún dev server quedó vivo esta vez).
