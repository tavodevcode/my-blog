# Review — feature 11 (post_engagement)

**Veredicto:** APPROVED

> Reviewer, 2026-06-11. Todo lo descrito abajo lo ejecuté de primera mano en
> esta sesión de review (no es la palabra del implementer).

## Checkpoints

- C1: [x] — Arnés completo; `./init.sh` exit 0 (lint, typecheck, 226 unit en 46 archivos, cero hex fuera de globals.css).
- C2: [x] — Una sola feature `in_progress` (la 11); `progress/current.md` describe la sesión activa; features `done` con tests verdes.
- C3: [x] — Capas respetadas: botones en `ui/` sin fetching (solo importan las actions), datos en `lib/queries`/`lib/actions`, pages componen. Cero hex en src/ fuera de globals.css (verificado por grep e init.sh). Ningún componente importa `@supabase/supabase-js` (el único import directo es `src/lib/supabase/int-test-helpers.ts`, helper de tests dentro de `lib/`, patrón ya aceptado en f4-f10). Sin console.log ni TODOs sueltos. Único lockfile `pnpm-lock.yaml`. `ejemplo-harness-subagentes-main/` y `my-blog.ui.lib.pen` intactos (git diff vacío).
- C4: [x] — RTL colocados (`clap-button.test.tsx`, `bookmark-button.test.tsx`) + actualizados los de post-article/post-card/feed-grid/page. `pnpm lint` y `pnpm typecheck` limpios. E2E `e2e/engagement.spec.ts` verde. `./init.sh --full` verde ejecutado por el reviewer (test:int 63/63, build de producción, suite e2e completa 18 passed / 6 skipped mobile-f21). Fidelidad visual con veredicto abajo.
- C5: [x] — Sin archivos basura (los untracked son la feature en curso + evidencias en `progress/design-refs/`); `progress/history.md` tiene la entrada de la última sesión cerrada (f10); la f11 está en su estado correcto (`in_progress`, pendiente del cierre del leader).

## Verificación de flujo REAL (criterios específicos f11)

1. **E2E re-ejecutado por el reviewer:** `pnpm exec playwright test e2e/engagement.spec.ts` → 1 passed (desktop-1440), 1 skipped (mobile, f21). Después `./init.sh --full` volvió a correr la suite completa: verde.
2. **Clap verificado por psql:** el usuario del run (`e2e+engagement-1781214103883@test.local`) quedó con `count = 2` en `claps` para `el-rio-recuerda` — exactamente los 2 clicks del spec sobre la fila única (post, user). El total del post pasó de 32 → 34 (y a 36 tras el run del --full): los claps suman sobre la misma fila, no crean duplicados.
3. **Tope 50 sin error:** demostrado por int test ejecutado contra el stack real (`engagement-core.int.test.ts`): incrementos 1→2, salto al borde (49), clap → 50, clap en el tope → no-op silencioso con count 50 (sin 23514). 63/63 int verdes.
4. **Bookmark persiste y se quita:** el e2e cubre persistencia tras reload; además verifiqué el toggle-off de punta a punta por UI real (sesión `e2e+review-f11-…`): tras reload `aria-pressed=true` → click → `false` → segundo reload sigue `false`, y por psql la fila en `bookmarks` desapareció (count 0).
5. **Anónimo → /signin:** asertado en el propio e2e (clap y bookmark como anónimo redirigen a `/signin`), verde en mi run.
6. **Contadores reales:** con el preview arriba, el HTML servido decía `Clap for this story (36 claps, 0 yours)` y psql devolvió `sum(count) = 36` para `el-rio-recuerda`. El total visible = suma en DB, exacto.
7. **RLS / client de sesión:** las actions (`src/lib/actions/engagement.ts`) usan `createClient` de `@/lib/supabase/server` (sesión, nunca service role; el admin client solo vive en el helper de int tests para setup/cleanup). Int tests cubren: anon no escribe claps/bookmarks, insert suplantando a otro user bloqueado por with check, update/delete de filas ajenas → 0 filas.
8. **PostCard sigue server component:** sin `'use client'` en `post-card.tsx`; el island es `BookmarkButton` (hoja). Sin N+1: `getBookmarkedPostIds` es UNA query batch `in('post_id', ids)` por página (Home y More Stories), verificado en `page.tsx` de ambas rutas y cubierto por su int test.
9. **Re-ejecutabilidad:** tras mi run de e2e, `pnpm test:int` 63/63 verdes SIN reset (y otra vez dentro del --full). El ajuste de `get-featured-posts.int.test.ts` (ranking recalculado de la DB con ancla del seed ≥ 20) es correcto y necesario: los claps e2e persisten y los conteos fijos del seed flaqueaban.
10. **Dev servers:** matados al cerrar; puerto 3000 libre (verificado con lsof).

## Fidelidad visual (byline vs b7LwnQ.jpeg, card vs W4saxa.png)

**APROBADA** (comparación de píxeles por el reviewer; comparación final vía pencil queda para el leader, como define el explore).

- Frame comparado: Article Reader `b7LwnQ` (byline) y Post Card `W4saxa`, a 1440×900 con sesión.
- Evidencias del reviewer en `progress/design-refs/`: `review-f11-byline-normal.png`, `review-f11-byline-active.png`, `review-f11-article-normal.png`, `review-f11-home-cards.png`.
- Byline estado normal: fila de iconos 20px stroke text-secondary con gap 18 idéntica al lenguaje de b7LwnQ (bookmark + share + ellipsis como en el diseño); el clap hand-heart + contador Geist 13 muted se integra a la IZQUIERDA del bookmark exactamente como documenta la decisión aceptada del leader (el .pen no tiene UI de claps). Share y ellipsis siguen decorativos aria-hidden.
- Byline estado activo: hand-heart y bookmark en accent-primary (bookmark con fill), contador incrementado — coherente con los tokens, sin colores nuevos.
- Card: composición de W4saxa intacta (cover 220 radius-xl, TagPill, título Playfair, excerpt, meta con avatar 28); bookmark 18px discreto a la derecha de la fila Meta, sin alterar el layout.
- Desviaciones: ninguna evidente más allá de la extensión clap+contador, que es decisión aceptada del leader (no hallazgo).

## Cambios requeridos

Ninguno.

## Notas para el leader

- Comparación final del byline vía MCP pencil contra `b7LwnQ` pendiente del leader (paso 3 del protocolo del explore).
- La feature sigue `in_progress`: marcarla `done`, history y commit son del flujo de cierre del leader.
