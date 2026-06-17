# Implementación — Feature 48 `follow_system`

> Sistema de follows: botón Follow real en el perfil de autor + quitar Message.
> Implementer. 2026-06-17. Estado: **PASS, listo para reviewer** (la feature
> sigue `in_progress`; la cierra el reviewer).

## Resumen

No existía sistema de follows: los botones Follow/Message del header del perfil
eran `<button disabled>` decorativos. Se crea la tabla `follows` con RLS, las
queries tipadas, las server actions, y se cablea el botón Follow (estado
Follow/Following) quitando el botón Message. El stat del header pasa de "N claps"
(sustituto sin follows) a "N followers" REALES desde la DB (el frame n48PY
muestra followers).

## 1. Migración (aditiva)

`supabase/migrations/20260616160000_follow_system.sql` (archivo nuevo, no toca
migraciones previas).

Tabla `follows` (estilo claps/bookmarks, RLS user↔fila):
- `follower_id uuid not null` → FK `profiles(id)` on delete cascade
- `following_id uuid not null` → FK `profiles(id)` on delete cascade
- `created_at timestamptz not null default now()`
- **PK compuesta `(follower_id, following_id)`** → un follow único por par
- **CHECK `follows_no_self` (`follower_id <> following_id`)** → no auto-follow
- Índice `follows_following_id_idx` en `following_id` (conteo de followers y
  `getFollowingAuthorIds` de la f49)

Grants: `select` a anon+authenticated; `insert, delete` a authenticated.

RLS (`alter table ... enable row level security`):
- `follows_select_all` — SELECT público (anon+authenticated, `using (true)`):
  los followers de un autor son públicos, como los claps.
- `follows_insert_own` — INSERT solo del propio follower (`with check
  (auth.uid() = follower_id)`).
- `follows_delete_own` — DELETE solo del propio follower (`using (auth.uid() =
  follower_id)`).

`database.types.ts` regenerado con `pnpm exec supabase gen types typescript
--local` + normalizado con `eslint --fix` (el generador emite comillas dobles;
el repo committea comillas simples — mismo proceso que en migraciones previas).
La tabla `follows` aparece en `Tables` con sus dos relaciones a `profiles`.
`pnpm db:reset` aplica las 7 migraciones limpiamente.

## 2. Queries tipadas — `src/lib/queries/get-following.ts`

- `isFollowing(supabase, viewerId, authorId)` (`:12`) — estado inicial del botón
  Follow. viewerId null/vacío o viewer===autor → false sin tocar la DB.
- `getFollowerCount(supabase, authorId)` (`:33`) — nº de followers (stat del
  header), `count: 'exact', head: true`.
- `getFollowingAuthorIds(supabase, viewerId)` (`:48`) — IDs que sigue el viewer;
  la **consume la f49** (feed Following). Anon → `[]`.

Todas tipadas con `database.types.ts` (tabla `follows`), ningún componente
importa `@supabase/supabase-js` directo.

## 3. Server actions

Núcleo testeable `src/lib/actions/follow-core.ts` (molde `engagement-core.ts`,
sin `'use server'`):
- `followAuthor(supabase, followerId, followingId)` (`:14`) — insert idempotente
  (tragará `23505` unique_violation = ya lo seguía).
- `unfollowAuthor(supabase, followerId, followingId)` (`:31`) — delete idempotente.

Actions `src/lib/actions/follow.ts` (`'use server'`, molde `engagement.ts`):
- `followAuthorAction(authorId, authorUsername)` (`:24`) y
  `unfollowAuthorAction(authorId, authorUsername)` (`:43`).
- Auth requerida; **anon → `redirect('/signin')`** (igual que el clap de la f11).
- **Prohíbe auto-follow** (`user.id === authorId` → error tipado; el CHECK es la
  barrera dura).
- `revalidatePath('/author/<username>')` para refrescar el conteo de followers SSR.
- Resultado tipado `FollowResult = { ok: true, following } | { ok: false, error }`.

## 4. Header del perfil + client island

`src/components/ui/follow-button.tsx` (client island nuevo, patrón
`bookmark-button.tsx` con `useTransition`):
- Estado Follow/Following persistido; toggle llama a la action correspondiente y
  refleja el estado devuelto (DB).
- `aria-pressed` comunica el estado; `disabled` en vuelo evita dobles envíos;
  `aria-label` nombra al autor ("Follow Maya Linde" / "Following Maya Linde").
- Reusa el design system: `Button variant='primary'` (Follow) /
  `variant='secondary'` (Following), con su efecto crayon y radius-full.

`src/components/ui/author-profile-header.tsx`:
- Cablea `FollowButton` (props `authorId/authorUsername/authorName/
  initialFollowing`). **Quita el botón Message** (decisión de producto: no hay
  backend de mensajería).
- En el perfil propio (`viewerId === author.id`) NO se muestra el botón.
- Stat: el frame n48PY muestra "stories · followers · following"; ahora muestra
  **"N stories · N followers"** REALES desde la DB (antes "N claps", sustituto
  sin tabla follows). Pluralización honesta ("1 follower" / "N followers").
- `AuthorProfileHeaderProps` gana `author.id`, `stats.followers` (antes `claps`),
  `viewerId`, `viewerFollowing`. Sigue siendo componente server puro.

`src/app/(main)/author/[username]/profile-content.tsx`:
- Resuelve el viewer (`supabase.auth.getUser()`), y añade `getFollowerCount` +
  `isFollowing` al `Promise.all` existente. Pasa `viewerId`/`viewerFollowing` y
  `stats={{ stories, followers }}` al header.

## Decisión del estado activo "Following" (extensión documentada)

El frame estático `n48PY` solo muestra el estado por defecto: **Follow = Button
primary** (accent-primary terracota, crayon, radius-full) — la implementación lo
respeta exactamente (ver capturas). El estado "Following" (tras seguir) NO está
en el frame: es la extensión que pide la feature. Decisión: **Following = Button
secondary** (surface-card), el mismo lenguaje visual que tenía el botón Message
del frame y el patrón habitual (un estado "ya hecho" se vuelve discreto, estilo
Medium). Coherente con el design system en light y dark; cero hex (usa tokens vía
`Button`).

Decisión del stat: el frame tiene 3 stats (stories/followers/following); se
refleja **followers** (lo pedido) y se mantiene el patrón de 2 stats del resto
del repo (no se añade "following", poco relevante en un perfil de autor). El dot
separador decorativo se conserva.

## Fidelidad visual (light + dark)

MCP pencil NO disponible en esta sesión (toolset restringido, mismo caso que
f31/f46). Fuente de verdad: el screenshot oficial del frame `n48PY` extraído por
el leader (`progress/design-refs/n48PY.jpeg`) — confirma Follow = Button primary
y el stat de followers. El componente del header ya fue verificado fiel a n48PY
en la f12; esta feature cablea el botón existente (no introduce frame nuevo).

Capturas reales del preview (`pnpm dev`, viewport 1440×900, deviceScaleFactor 2,
sesión real de un usuario del seed siguiendo a mayalinde):
- `progress/design-refs/impl-f48-header-follow-light.png` — estado Follow
  (primary terracota), stat "4 stories · 0 followers".
- `progress/design-refs/impl-f48-header-following-light.png` — estado Following
  (secondary), stat "4 stories · 1 follower".
- `progress/design-refs/impl-f48-header-follow-dark.png` — Follow dark (accent
  dark, label claro, crayon cálido).
- `progress/design-refs/impl-f48-header-following-dark.png` — Following dark
  (surface-card dark, label claro).

Comparación: estructura (avatar 116 stroke crayon + sombra, nombre Playfair,
bio centrada, stats, botón centrado debajo), tipografías, color del Follow
(accent-primary) y crayon coinciden con `n48PY`. La DB del seed quedó limpia tras
las capturas (0 filas en `follows`).

## Tests

- **Integración** `src/lib/actions/follow-system.int.test.ts` (8 tests, stack
  local real, 2 usuarios desechables por run): follow crea/persiste entre
  sesiones, idempotencia, `getFollowerCount`/`getFollowingAuthorIds`,
  unfollow baja el conteo, **CHECK `follows_no_self` (23514) impide auto-follow**,
  **RLS: anon no inserta, no se puede suplantar otro `follower_id`, no se borran
  follows ajenos** (using filtra → 0 filas).
- **RTL** `src/components/ui/follow-button.test.tsx` (5 tests): Follow=primary/
  aria-pressed=false, Following=secondary/aria-pressed=true, click dispara la
  action correcta y refleja el estado, error como alert.
- **RTL** `author-profile-header.test.tsx` (actualizado): stat "N followers",
  Follow cableado (enabled) y **Message ya no se renderiza**, estado Following
  inicial, perfil propio sin botón.
- **RTL** `profile-content.test.tsx` (actualizado): mock de `auth.getUser` +
  `get-following` + action de follow; assert del stat de followers y del botón.
- **E2E** `e2e/follow.spec.ts` (nuevo): logueado sigue a mayalinde → botón pasa a
  Following → reload persiste (DB) + conteo +1 → unfollow → anon que pulsa Follow
  redirige a `/signin`. `e2e/author.spec.ts` actualizado (Follow enabled, sin
  Message, stat followers).

## `./init.sh --full` — resultado real (VERDE de punta a punta)

```
5. Tokens: cero hex fuera de globals.css   [OK]
6. Lint (neostandard)                       [OK]
7. Typecheck                                [OK]
8. Tests unitarios                          [OK]  762 passed (129 files)
9. Supabase local                           [OK]
10. Tests de integración                    [OK]  173 passed (36 files)
11. Build de producción                     [OK]
12. E2E (playwright)                         [OK]  115 passed (desktop-1440 + mobile-390)
Resumen: [OK] Entorno listo.
```

Este run salió 100% verde, incluidos los E2E que el leader marcó como flaky/
ajenos (`a11y-seo.spec.ts:21`, `mobile-extended.spec.ts:76`) — no se tocaron.

## Restricciones cumplidas

- Cero hex fuera de `globals.css` (check del init verde).
- Solo pnpm.
- Ningún componente importa `@supabase/supabase-js` directo (clientes ssr).
- Migración aditiva (no edita previas); `database.types.ts` regenerado y
  committeado.
- No se rompe el perfil de autor (f12), ni el filtrado de archivados (f46): no
  se tocaron sus queries; `getAuthorStats` sigue intacto (solo se usa `.stories`).

## Nota — archivos ajenos en el árbol

`e2e/a11y-seo.spec.ts`, `src/components/providers/transition-router-provider.*`
y `progress/{impl,review}_flaky_a11y_focus.md` aparecen modificados/nuevos en
`git status` pero **NO son de esta feature** (son del esfuerzo paralelo que
arregla el flaky a11y). No los toqué.
