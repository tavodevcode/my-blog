# Review — Feature 48 `follow_system`

**Veredicto: APPROVED**

Reviewer independiente. 2026-06-17. Verificado contra el código real (no solo el
informe del implementer), `./init.sh --full` y `pnpm test:int` ejecutados por el
reviewer con el stack local arriba. Feature de DB + RLS + UI.

---

## Acceptance criteria (uno por uno, con evidencia)

### AC1 — Follow/unfollow desde el perfil; estado persiste; anon → /signin ✅
- `src/components/ui/follow-button.tsx` — client island con `useState` +
  `useTransition` (patrón `bookmark-button.tsx`). `:58` `variant={following ?
  'secondary' : 'primary'}`, `:62` `aria-label` con el nombre del autor, `:64`
  label Follow/Following. `disabled={pending}` evita dobles envíos.
- Persistencia: el estado inicial lo resuelve `isFollowing` en SERVER
  (`profile-content.tsx:27`) y se pasa como `initialFollowing`; tras toggle el
  componente refleja `result.following` (de la DB). El E2E
  `e2e/follow.spec.ts:42-47` recarga y comprueba que Following persiste + conteo
  +1 (SSR de la DB).
- Anon → `/signin`: `src/lib/actions/follow.ts:28` y `:51`
  `if (user === null) redirect('/signin')` — idéntico al clap de la f11
  (`engagement.ts:25`). E2E `follow.spec.ts:61-63` lo prueba (signout → click
  Follow → URL /signin).

### AC2 — Tabla follows con migración aditiva + RLS; types regenerados ✅
- `supabase/migrations/20260616160000_follow_system.sql` — **archivo nuevo**, no
  toca ninguna de las 6 migraciones previas (confirmado: `git status` solo lo
  añade; `pnpm db:reset` aplica las 7 limpiamente desde cero).
- Tabla `follows`:
  - `follower_id`/`following_id uuid not null references public.profiles(id) on
    delete cascade` (`:12-13`).
  - **PK compuesta `(follower_id, following_id)`** (`:15`) → follow único por par
    (bloquea duplicados).
  - **CHECK `follows_no_self (follower_id <> following_id)`** (`:17`) → no
    auto-follow.
  - Índice `follows_following_id_idx` en `following_id` (`:25`) para conteos y
    `getFollowingAuthorIds`.
- RLS (`:38` enable):
  - `follows_select_all` SELECT a anon+authenticated `using (true)` (`:42-43`) —
    followers públicos, como los claps.
  - `follows_insert_own` INSERT authenticated `with check ((select auth.uid()) =
    follower_id)` (`:45-46`).
  - `follows_delete_own` DELETE authenticated `using ((select auth.uid()) =
    follower_id)` (`:48-49`).
  - Grants gruesos: select anon+auth, insert/delete solo authenticated (`:31-32`).
- `database.types.ts` regenerado y committeado: `follows` aparece en `Tables`
  (`:109-141`) con Row/Insert/Update y las DOS Relationships a `profiles`
  (`follows_follower_id_fkey`, `follows_following_id_fkey`).

### AC3 (acceptance del listado) — RLS / integridad (lo más importante) ✅
Leída la SQL y cruzada con `follow-system.int.test.ts` (8 tests, stack local
real, ejecutados verdes por el reviewer):
- (a) **No suplantar follower_id ajeno**: `with check (auth.uid() = follower_id)`.
  Test `:92-99` — follower intenta insertar con `follower_id = author.id` → error.
- (b) **No borrar follows ajenos**: `using (auth.uid() = follower_id)`. Test
  `:101-118` — el delete de una fila ajena afecta 0 filas (sin error, no borra) y
  la fila sigue viva.
- (c) **No auto-follow**: CHECK `follows_no_self`. Test `:76-83` — insert directo
  `follower_id = following_id` → error **23514** (check_violation). Además la
  action lo rechaza antes (`follow.ts:32-34`).
- (d) **Duplicado**: PK compuesta. La idempotencia se ejercita en `:51-55`
  (seguir dos veces no rompe; el conteo sigue 1); `follow-core.ts:24` traga el
  **23505** unique_violation.
- (e) **anon no inserta**: test `:85-90`.
- Conteos/persistencia: `getFollowerCount` y `getFollowingAuthorIds` testeados
  (`:57-65`), unfollow baja el conteo (`:67-74`), persistencia entre sesiones
  con re-login (`:42-49`).

### AC4 — Header: Follow cableado, Message removido, conteo de DB ✅
- `src/components/ui/author-profile-header.tsx`:
  - `:121-130` monta `<FollowButton>` (props authorId/authorUsername/authorName/
    initialFollowing). En el perfil propio (`isOwnProfile`, `:60`) NO se muestra.
  - **Message removido**: grep en el árbol → cero `<button>` "Message"
    renderizado; solo quedan comentarios (`:13`, `:119`) y una aserción de test
    que confirma su ausencia. El E2E `author.spec.ts:38` asierta
    `getByRole('button', {name:/Message/}).toHaveCount(0)`.
  - Conteo desde la DB: `:114` `countLabel(stats.followers, 'follower')`;
    `followers` viene de `getFollowerCount(supabase, author.id)`
    (`profile-content.tsx:26`). Pluralización honesta (`countLabel`, `:49-53`:
    "1 follower" / "N followers").
  - `getAuthorStats` INTACTO (sigue devolviendo `{stories, claps}`); profile
    solo consume `.stories`. Sin regresión a f12/f46.
- `getFollowingAuthorIds(supabase, viewerId)` existe para la f49
  (`get-following.ts:47`), anon → `[]`.

### AC5 — Cero hex fuera de globals.css; tests RTL + E2E ✅
- Cero hex: `./init.sh` paso 5 [OK]. El botón usa `Button` (tokens vía
  `bg-accent-primary`/`bg-surface-card`), cero hex inline.
- RTL `follow-button.test.tsx` (5 tests): Follow=primary/aria-pressed=false
  (`bg-accent-primary`), Following=secondary/aria-pressed=true (`bg-surface-card`),
  click llama a la action correcta y refleja estado, error como `role=alert`.
- RTL `author-profile-header.test.tsx`: stat "N followers", Follow enabled,
  **Message ausente** (`:61`), Following inicial, perfil propio sin botón.
- RTL `profile-content.test.tsx` actualizado (mock auth.getUser + get-following).
- E2E `follow.spec.ts` (logueado: follow→Following→reload persiste +1→unfollow;
  anon→/signin) + `author.spec.ts` actualizado.

---

## Análisis de RLS / CHECK (detalle)

| Vector | Defensa | Verificado |
|---|---|---|
| anon inserta follow | grant insert solo a authenticated + `with check` | int `:85-90` ✅ |
| suplantar follower_id ajeno | `with check (auth.uid()=follower_id)` | int `:92-99` ✅ |
| borrar follow ajeno | `using (auth.uid()=follower_id)` → 0 filas | int `:101-118` ✅ |
| auto-follow | CHECK `follows_no_self` (23514) + guard en action | int `:76-83` ✅ |
| follow duplicado | PK `(follower_id, following_id)` (23505 tragado) | int `:51-55` ✅ |
| lectura de followers | SELECT `using(true)` público | conteos `:57-65` ✅ |

`(select auth.uid())` (subquery) es el patrón performante recomendado por
Supabase y consistente con el resto de policies del repo. La autorización vive en
la DB (RLS+CHECK); la action no duplica validación salvo el atajo de UX del
auto-follow (mensaje claro antes de tocar la DB).

## Fidelidad visual — APROBADA (light + dark)

Reviewer SIN MCP pencil (igual que el implementer; toolset restringido). Base: el
header ya fue dictaminado fiel a `n48PY` en la f12; esta feature cablea el botón
existente y NO introduce frame nuevo. El estado "Following" es una extensión que
el frame estático no muestra. Inspeccionadas las 4 capturas reales del implementer
(`progress/design-refs/impl-f48-header-*.png`, leídas como PNG):

- **Follow light** (`impl-f48-header-follow-light.png`): Button PRIMARY terracota
  (accent-primary) con efecto crayon y radius-full, centrado bajo los stats;
  avatar 116 con stroke crayon + sombra; nombre Playfair; bio centrada; stat
  "4 stories · 0 followers" con dot separador. Coincide con n48PY.
- **Following light**: Button SECONDARY (surface-card claro), label "Following";
  stat "4 stories · 1 follower" (pluralización correcta).
- **Follow dark**: accent-primary dark (terracota), label claro, crayon cálido,
  sobre surface-primary dark. Coherente con la paleta dark oficial (f30/f36).
- **Following dark**: surface-card dark, label claro.

Frame comparado: `n48PY` (Author Profile, header IUrky) a 1440. Desviaciones:
**ninguna evidente**. La decisión "Following = Button secondary" es coherente con
el design system (mismo lenguaje que tenía el botón Message del frame; patrón
"estado ya hecho se vuelve discreto"). Documentada en `impl_follow_system.md`.

## Verificación ejecutada por el reviewer (resultados reales)

`pnpm db:reset` — **7 migraciones aplican desde cero** + seed, sin errores.

`pnpm test:int` (stack local):
```
Test Files  36 passed (36)
      Tests  173 passed (173)
```
Incluye los 8 nuevos de `follow-system.int.test.ts` (RLS/CHECK/conteos/persistencia).

`./init.sh --full` — **VERDE de punta a punta**:
```
 5. Tokens: cero hex fuera de globals.css   [OK]
 6. Lint (neostandard)                       [OK]
 7. Typecheck                                [OK]
 8. Tests unitarios                          [OK]  762 passed (129 files)
 9. Supabase local                           [OK]
10. Tests de integración                     [OK]  173 passed (36 files)
11. Build de producción                      [OK]
12. E2E (playwright)                          [OK]  146 tests (desktop-1440 + mobile-390)
Resumen: [OK] Entorno listo.
```
Este run salió **100% verde, sin un solo fallo e2e** — ni siquiera afloraron los
flaky/ajenos conocidos (`a11y-seo.spec.ts:21`, `mobile-extended.spec.ts:76`). No
hay ningún fallo causado por la f48.

## Comprobaciones de arquitectura / convenciones

- Capas correctas: query en `lib/queries/get-following.ts`, core testeable en
  `lib/actions/follow-core.ts` (sin `'use server'`), action en
  `lib/actions/follow.ts` (`'use server'`), island en `components/ui/`.
- Cero `@supabase/supabase-js` directo en los archivos nuevos (clientes ssr vía
  `TypedSupabaseClient`/`createClient`).
- Sin `console.log`/TODO sueltos en el código nuevo. Sin dependencias nuevas
  (package.json/lock fuera del diff de la feature).
- Solo pnpm. Migración aditiva. `database.types.ts` regenerado y committeado.

## Nota sobre archivos ajenos en el árbol

`e2e/a11y-seo.spec.ts`, `src/components/providers/transition-router-provider.*` y
`progress/{impl,review}_flaky_a11y_focus.md` aparecen en `git status` pero NO son
de la f48 (esfuerzo paralelo del flaky a11y). No afectan al veredicto: el
`./init.sh --full` salió verde igualmente.

## Cambios requeridos

Ninguno. La feature cumple los 5 acceptance, la RLS/CHECK es correcta y está
probada, la fidelidad visual es coherente con n48PY en light y dark, y toda la
suite (`./init.sh --full` + `pnpm test:int`) está verde. **APPROVED.**
