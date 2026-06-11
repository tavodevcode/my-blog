# Explore — Sign In / Create Account (feature 8: auth_sign_in_up)

> Verificado por el leader el 2026-06-11 con `mcp pencil batch_get`
> (readDepth 7, includePathGeometry) contra `my-blog.ui.lib.pen`. Subagentes
> sin MCP pencil: este archivo + `progress/design-refs/WLzu1.jpeg` (Sign In)
> y `c5vZ7X.jpeg` (Create Account) son la fuente de verdad.

## Layout común (ambos frames: 1440×900, fill `$surface-primary`, clip)

Dos paneles a pantalla completa, SIN nav ni footer (ya lo garantiza el
route group `(auth)` de la f3):

### Panel izquierdo — Auth Illustration Panel (width 620)

Vertical, justify center, gap 28, padding [0,60], alignItems center:
- **Story Plate**: 440×480, `$radius-xl`, clip, imagen
  `public/images/generated-1781140858526.png` (la MISMA en ambas
  pantallas), rotación 2° CCW (= CSS `rotate(-2deg)`), stroke crayon
  `#5B4636` 1.5 + sombra `#5B463652` (2,3).
- Cita: Playfair 21 itálica, lineHeight 1.5, centrada, width 380,
  `$text-primary`. Sign In: «"Every story begins with someone opening the
  book."». Signup: «"Blank pages are just stories waiting politely."».
- Caption: Geist 12 `$text-muted`. Sign In: "— The gusblog field guide,
  page one". Signup: "… page two".
- 4 sparkles lucide `sparkle` `$accent-primary` absolutos (decorativos,
  `aria-hidden`): 16@(60,120) rot10, 14@(540,170) rot-15, 13@(80,690)
  rot25, 15@(520,640).

### Panel derecho — Auth Form Panel (resto)

Vertical, justify center, gap 20, alignItems center. Elementos (todos
width 360 salvo logo/heading):

1. **Auth Logo** (gap 10): crayon circle 36×36 (misma geometry del logo del
   nav, stroke 1.5) + quill (lucide `feather`) 18 blanco + "gusblog"
   Playfair 26/700.
2. **Heading block** (gap 8, centrado): Sign In → "Welcome back" Playfair
   34/700 + "Sign in to keep reading and writing stories." Inter 14
   `$text-secondary`. Signup → "Begin your story" + "It takes a minute.
   Your first draft can wait.".
3. **Auth Toggle** 360×44: contenedor `$surface-card` radius-full padding 4
   + crayon outline absoluto (path viewBox `0 0 320 44`, stroke `#5B4636`
   1.3, la MISMA geometry del Search Pill/Email Input:
   `M22 3c68-1.5 208 1 276-0.5 12-0.5 19 6.5 18.5 19.5-0.5 11-6.5
   19.5-19.5 19-67 2.5-202-0.5-273 1-12 0.6-20.5-6-20-19.5 0.4-12.5 7-18.9
   18-19.5z`, preserveAspectRatio none). Dos segmentos `fill_container`:
   activo = fill `$accent-primary` radius-full, label Inter 14/600 blanco;
   inactivo = transparente, label Inter 14 `$text-muted`. **Son navegación
   real entre `/signin` y `/signup`** (links). En Sign In el activo es
   "Sign in"; en Create Account, "Create account".
4. **Campos** (gap 14), cada uno 360×46: fill `#FFFFFF` (var blanca),
   radius-full, padding [0,18], gap 10, crayon outline absoluto (mismo path,
   stroke 1.3), icono lucide 16 `$text-muted` + input Inter 14 (placeholder
   `$text-muted`):
   - Sign In: email (`mail`, "you@example.com") y password (`lock`, "Your
     password", icono `eye` al final — toggle mostrar/ocultar password:
     hazlo funcional, es trivial y accesible, `aria-pressed`).
   - Signup: name (`user-round`, "What should we call you?"), email,
     password ("Create a password", con `eye`) + **Password Hint Row**
     (gap 6): lucide `sparkles` 12 `$accent-primary` + "At least 8
     characters — make it something you'd write home about" Geist 12
     `$text-muted`.
   - Sign In además: **Forgot Row** (width 360, justify end): "Forgot your
     password?" Geist 12 `$accent-primary` → link a `/reset-password`
     (ruta de la f9; precedente f3: los links del nav apuntaban a rutas
     futuras del diseño).
5. **Submit**: Button Primary 360×42 — "Sign in" / "Create account".
6. **Divider** (width 360, gap 12): línea 1px `$border-subtle` + "or"
   Geist 12 `$text-muted` + línea.
7. **Google**: Button Secondary 360×42 — "Continue with Google" / "Sign up
   with Google". **Decisión:** OAuth NO está en el acceptance (solo
   email/password) → botón deshabilitado honesto con `title` (patrón
   Subscribe/Follow). La feature de OAuth no existe en el backlog.
8. **Legal**: "By continuing you agree to gusblog's quiet terms: be kind,
   write honestly, no noise." Geist 11, lineHeight 1.5, centrado, width
   360, `$text-muted`.

## Backend / Server Actions (verificado contra la migración de la f4)

- `handle_new_user` (SECURITY DEFINER) construye el profile así:
  `username` = `raw_user_meta_data->>'username'` o, si falta, la parte
  local del email (con sufijo anti-colisión); `name` =
  `raw_user_meta_data->>'name'` o el username; `avatar_url` opcional.
  → el signup debe llamar `supabase.auth.signUp({ email, password,
  options: { data: { name } } })` con el name del formulario.
- Password del seed: `SEED_USER_PASSWORD=gusblog-dev-2026` (.env.example) —
  útil para E2E de signin con usuario del seed.
- Server Actions en el patrón App Router (`'use server'`), usando el client
  de `lib/supabase/server.ts`. Errores de credenciales → de vuelta al
  formulario vía `useActionState` (mensaje inline estilizado con tokens,
  p. ej. texto `$accent-primary`/rojo no existe en tokens — usa
  `$text-primary` sobre pill `$accent-secondary` o texto `$accent-primary`;
  elige algo sobrio coherente con el design system y documéntalo). SIN
  pantalla rota ni throw sin captura.
- Signout: Server Action que llama `supabase.auth.signOut()` + redirect.

## Sesión en el chrome (TopNav) y rutas protegidas

- El layout `(main)` (f3) pasa hoy `user=null` al TopNav. Ahora debe leer
  la sesión server-side (`supabase.auth.getUser()` + profile vía query) y
  pasar `{ name, avatarUrl }`. Con sesión el TopNav ya renderiza Write +
  Avatar (f3).
- **Signout accesible en desktop:** el diseño wcsxw no trae menú — decisión:
  el Avatar del nav pasa a ser un botón con menú accesible mínimo (único
  item "Sign out"), visualmente idéntico en reposo. Documentado como
  extensión necesaria para el flujo del acceptance.
- **Rutas protegidas**: `/write`, `/library`, `/dashboard`, `/settings`
  redirigen a `/signin` sin sesión. Hazlo en `src/middleware.ts` /
  `lib/supabase/middleware.ts` (el `updateSession` de la f5 dejó la
  protección explícitamente para esta feature). Las rutas aún no existen
  (f10/17/18/19): la protección debe funcionar igual (redirect ANTES del
  404). Con sesión, esas rutas siguen al 404 default — correcto por ahora.
- Opcional barato (decide el implementer): con sesión, `/signin` y
  `/signup` redirigen a `/`.

## Tests / E2E (acceptance)

- E2E: signup con email único (timestamp) → nav muestra avatar y Write →
  signout → signin con el mismo usuario → nav muestra avatar. + protegidas
  redirigen a /signin sin sesión. + error de credenciales malas se muestra
  en el formulario.
- Integración: ya existe `auth.int.test.ts` (f4) para el trigger; añade
  int tests SOLO si tocas queries nuevas (patrón f5).
- RTL: formularios (labels accesibles, error visible con role apropiado,
  toggle activo correcto por página), nav con menú signout.
- ⚠️ E2E de signup crea usuarios nuevos en la DB local: usa emails únicos
  por run (p. ej. `e2e+<timestamp>@test.local`) para ser re-ejecutable.

## Protocolo de fidelidad visual adaptado

1. Implementer: compara contra `WLzu1.jpeg` / `c5vZ7X.jpeg` y registra en
   `progress/impl_auth_sign_in_up.md`.
2. Reviewer: captura ambas rutas a 1440×900 (`review-f8-signin.png`,
   `review-f8-signup.png`) y compara. `./init.sh --full` OBLIGATORIO (el
   acceptance lo exige en el review).
3. Leader: comparación final vía pencil contra WLzu1 y c5vZ7X.
