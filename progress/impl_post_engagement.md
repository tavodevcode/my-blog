# Implementación — Feature 11: post_engagement (claps y bookmarks)

> Implementer, 2026-06-11. Fuente de decisiones:
> `progress/explore_post_engagement.md` (el .pen no tiene UI de claps;
> extensión mínima en el lenguaje del byline de b7LwnQ).

## Archivos nuevos

| Archivo | Qué es |
|---|---|
| `src/lib/actions/engagement-core.ts` | Núcleo testeable de las mutaciones: `applyClap` (fila única por (post,user), insert count=1 / incremento con clamp a `MAX_CLAPS_PER_USER=50` — no-op en el tope, nunca dispara el CHECK 23514), `toggleBookmarkRow`, `readClapTotals`. Sin `'use server'`: lo envuelven las actions y lo ejercitan los int tests (una action de Next no es invocable fuera de su runtime). |
| `src/lib/actions/engagement.ts` | Server Actions finas `clapPost` / `toggleBookmark`: sesión → anon `redirect('/signin')` (acceptance), core, `revalidatePath('/', 'layout')` (mismo criterio que `publishPost`), resultado tipado `{ ok: true, … } | { ok: false, error }`. |
| `src/lib/queries/get-post-engagement.ts` | Total de claps del post (suma pública de counts), claps propios y bookmark propio. Anon → 0/false. |
| `src/lib/queries/get-bookmarked-post-ids.ts` | Batch único por lista de ids para las cards (no N+1); anon o lista vacía → `[]`. |
| `src/components/ui/clap-button.tsx` | Client island: lucide `hand-heart` 20px + contador Geist 13 `text-muted`. `text-secondary` sin clap propio, `accent-primary` con clap; `aria-pressed` + `aria-label` con el conteo ("Clap for this story (N claps, M yours)"). El estado visible se actualiza con los totales REALES que devuelve la action. `disabled` mientras la action vuela (sin dobles envíos ni clicks tragados). |
| `src/components/ui/bookmark-button.tsx` | Client island toggle: 20px byline / 18px card, `accent-primary` + `fill-current` guardado, `aria-pressed`, label contextual en cards ("Bookmark <título>"). `relative` para quedar sobre el stretched link de la card. |
| `src/lib/actions/engagement-core.int.test.ts` | Incremento desde 0, tope 50 (no-op sin violar el CHECK), bookmark persiste entre sesiones, RLS anon y filas ajenas (insert suplantado bloqueado; update/delete ajeno → 0 filas). |
| `src/lib/queries/get-post-engagement.int.test.ts` | Vista anon (total público, 0/false) y vista logueado (sus claps dentro del total, su bookmark; el bookmark sigue privado para anon). |
| `src/lib/queries/get-bookmarked-post-ids.int.test.ts` | [] con lista vacía, [] para anon, solo los ids del usuario en el batch. |
| `src/components/ui/clap-button.test.tsx`, `bookmark-button.test.tsx` | RTL: estados, aria-pressed, colores por token, error como `role=alert` sin pantalla rota (action mockeada; el comportamiento real lo cubren los int). |
| `e2e/engagement.spec.ts` | Usuario e2e nuevo por run (patrón f8) → artículo del seed `el-rio-recuerda` → clap (el contador visible y el label incrementan con el total real) → segundo clap → bookmark → reload (todo persiste) → signout → anónimo: clap y bookmark redirigen a `/signin`. |

## Archivos modificados

- `src/components/ui/post-article.tsx` — prop nueva `engagement`
  (postId/totalClaps/userClaps/bookmarked). La fila de iconos del byline
  (gap 18, iconos 20px de b7LwnQ) ahora es: ClapButton + contador,
  BookmarkButton real, y share/ellipsis siguen decorativos `aria-hidden`.
- `src/components/ui/post-card.tsx` — `id` en `PostCardPost` (la mutación va
  por post_id) y prop `bookmarked`; BookmarkButton 18px `ml-auto` a la
  derecha de la fila Meta (único engagement de la card, W4saxa no trae más).
- `src/components/ui/feed-grid.tsx` — prop `bookmarkedPostIds` (array
  serializable al client component) → Set → cards.
- `src/app/(main)/page.tsx` — `getBookmarkedPostIds` en batch sobre el feed.
- `src/app/(main)/post/[slug]/page.tsx` — `getPostEngagement` +
  `getBookmarkedPostIds` (relacionados) en `Promise.all`; MoreStories pinta
  el estado de cada card.
- `src/lib/supabase/int-test-helpers.ts` — `createIntTestUser` /
  `deleteIntTestUser` (usuario desechable por run con username corto
  explícito: el derivado del email superaba el CHECK de 39 chars y abortaba
  el signup en el trigger; el delete cascada limpia sus claps/bookmarks).
- Tests actualizados por el shape/byline nuevos: `post-article.test.tsx`
  (3 botones: clap/bookmark reales + Follow disabled; decorativos ahora 2
  svgs), `post-card.test.tsx`, `feed-grid.test.tsx`, `page.test.tsx` (mocks
  de la query batch y de las actions).
- `src/lib/queries/get-featured-posts.int.test.ts` — ⚠️ ajuste requerido por
  el acceptance: assertaba el ranking con los conteos EXACTOS del seed
  (esquinas=20 > el-rio=17) y los claps de e2e persisten (el-rio superó a
  esquinas tras 2 runs). Ahora el ranking esperado se recalcula de la DB
  (directo de posts+claps, no vía la query bajo test) con ancla del seed
  (top ≥ 20). Mismo criterio anti-flaky que `seed.int.test.ts` (f8/f10).
  `seed.int.test.ts` no necesitó cambios (su assert de claps es `count ≥ 1`,
  invariante por el CHECK).

## Decisiones

1. **Core separado de las actions** (`engagement-core.ts`): las actions de
   Next no se pueden invocar desde vitest; el core recibe el client tipado y
   se testea por integración contra el stack real (sin mocks), y las actions
   quedan finas (auth + revalidate + error tipado).
2. **Tope 50 con clamp en código** además del CHECK: en el tope el clap es
   no-op silencioso (devuelve totales actuales), nunca un error de DB.
3. **Sin optimismo local**: el botón refleja los totales que devuelve la
   action (DB). Con el stack local la latencia es mínima y el contador nunca
   miente; `disabled` durante el vuelo evita dobles envíos (y de paso hace
   determinista el doble click del E2E, que antes flakeaba).
4. **Cards**: solo bookmark (decisión del explore); estado inicial por batch
   (`getBookmarkedPostIds`), una query por página, no por card.

## Verificación

- `./init.sh` → verde (lint, typecheck, 226 unit en 46 archivos, cero hex
  fuera de globals.css).
- `pnpm test:int` → 63/63 verdes, dos veces seguidas (re-ejecutable).
- `pnpm e2e` (suite completa) → 18 passed / 6 skipped (mobile, f21);
  `engagement.spec.ts` verde 4 runs consecutivos tras el fix del disabled.
- **Tras `pnpm e2e`, `pnpm test:int` verde SIN reset** (criterio f11).
- Dev servers matados al cerrar (puerto 3000 libre).

## Fidelidad visual (byline vs b7LwnQ.jpeg, card vs W4saxa.png)

- Capturas en `progress/design-refs/`:
  - `impl-f11-article-anon.png` (1440×900, estado base anónimo),
  - `impl-f11-article-engaged.png` (clap+bookmark activos accent-primary),
  - `impl-f11-byline-2x.png` (recorte 2x del header del artículo),
  - `impl-f11-home-cards.png` (feed con bookmark discreto en la fila Meta).
- Comparación: la fila de iconos del byline conserva el lenguaje exacto de
  b7LwnQ (iconos 20px stroke `text-secondary`, gap 18, alineada al extremo
  derecho de la fila del autor); el clap+contador (hand-heart + "32" Geist
  13 muted) se integra a la IZQUIERDA del bookmark como extensión
  documentada; share/ellipsis idénticos al diseño. La card mantiene la
  composición de W4saxa con el bookmark 18px discreto a la derecha de la
  meta. Sin desviaciones de layout, color o tipografía.

## Estado

Pendiente de reviewer. No marcado `done` (lo hace el flujo leader/reviewer).
