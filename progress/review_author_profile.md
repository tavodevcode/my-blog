# Review — feature 12 (author_profile)

**Veredicto:** APPROVED

> Reviewer, 2026-06-11. Verificación de primera mano: `./init.sh`,
> `./init.sh --full`, `pnpm test:int` post-e2e sin reset, psql, curl,
> browser real (navegación + expand) y captura propia a 1440.

## Checkpoints

- C1: [x] — 4 archivos base + 4 docs + `.husky/pre-commit` presentes; `./init.sh` exit 0.
- C2: [x] — exactamente 1 feature `in_progress` (la 12, NO marcada done); `progress/current.md` describe esta sesión sin basura.
- C3: [x] — 4 capas respetadas (queries en `lib/queries`, página de composición pura, UI sin fetching); cero hex fuera de globals.css (init.sh); cero `@supabase/supabase-js` en componentes (grep limpio); sin console.log; único lockfile `pnpm-lock.yaml`; `ejemplo-harness-subagentes-main/` y `my-blog.ui.lib.pen` intactos (git status limpio sobre ambos).
- C4: [x] — test colocado junto a cada componente/util nuevo (header, tabs, grid, about card, format-date, post-article) + int test de `getAuthorStats`; lint/typecheck limpios; E2E `e2e/author.spec.ts` presente y `./init.sh --full` verde ejecutado por el reviewer; veredicto visual abajo; 247 unit verdes en 50 archivos.
- C5: [x] — sin archivos sueltos sospechosos (los untracked son los archivos de la feature + refs deliberadas en `progress/design-refs/`); `progress/history.md` tiene la entrada de la última sesión cerrada (f11; la f12 vive en `current.md` porque la sesión sigue abierta); feature 12 reflejada en su estado correcto (`in_progress`).

## Verificación funcional (criterios F12)

1. **Perfil real cotejado por psql.** DB: mayalinde 17 published / 41 claps recibidos; junokade 4 / 20. HTML servido (`/author/mayalinde`): "17 stories · 41 claps" — exacto. `/author/junokade`: "4 stories · 20 claps", bio del seed visible, 4 `<article>` y el draft `borrador-poemas-del-puerto` AUSENTE del HTML. Solo published (`get-author-posts.ts` filtra `status=published`; el filtro también es explícito en `get-author-stats.ts` para que el propio autor logueado vea counts públicos).
2. **404 real.** `curl -w "%{http_code}" /author/este-username-no-existe` → `404` (vía `notFound()` en `page.tsx:39`).
3. **E2E re-ejecutado.** `./init.sh --full` corre la suite completa: verde (incluye `e2e/author.spec.ts`: byline → perfil con h1 + cards; junokade exacto; 404). Asserts robustos a posts e2e (≥, regex, y junokade como autor no mutado).
4. **Byline → perfil sin romper RTL.** Browser real: `/post/el-rio-recuerda` tiene 2 links "Maya Linde" (byline stretched + bio card), el click navega a `/author/mayalinde`. `post-article.test.tsx` actualizado (los únicos links del artículo son los 2 del autor con href `/author/martaellison`; pills sin enlazar hasta f13) y toda la suite unit re-corrida verde.
5. **Honestidad.** Follow/Message `disabled` con `title="...not available yet"` en el HTML servido; cero "followers/following" en la página (grep negativo) y test RTL que lo asegura; postcard plate con `alt='' aria-hidden` (verificado en HTML); "Show all 17 stories" con N REAL de la DB y expand honesto probado en browser: 4 → 17 articles y el botón desaparece.
6. **Tests colocados.** 6 archivos `.test.tsx`/`.test.ts` junto a lo nuevo/modificado + `get-author-stats.int.test.ts` (junokade exacto 4/20, mayalinde relativo + consistencia con getAuthorPosts, id sin filas → 0/0). Aserciones concretas (roles, clases token, atributos), nada de "no explota".
7. **Verificación ejecutada por el reviewer.** `./init.sh` verde (247 unit). `./init.sh --full` verde (supabase, test:int 66/66, build de producción, e2e completo). Tras el e2e, `pnpm test:int` re-ejecutado SIN reset: 66/66 verde en 804ms. Captura propia full-page 1440 en `progress/design-refs/review-f12-author.png`. Dev/prod servers matados (puerto 3000 libre, verificado con curl fallido).
8. **Higiene.** Cero hex en src fuera de globals.css; cero supabase-js directo en componentes; `.pen` sin tocar; feature NO marcada done.

## Fidelidad visual (vs `progress/design-refs/n48PY.jpeg`)

**APROBADA** (con las desviaciones YA aceptadas por el leader en `progress/explore_author_profile.md`; comparación final vía MCP pencil pendiente del leader, que no está disponible en esta sesión).

- Frame comparado: Author Profile (`n48PY`) a 1440 full-page, captura propia `review-f12-author.png` sobre build de producción.
- Composición idéntica: nav con Authors activo → header centrado (avatar 116 con stroke crayon, nombre Playfair 42 h1, bio centrada, stats con dots, Follow primary + Message secondary) → tabs Stories activo con underline accent + About/Saved muted + rule → grid 2-col de PostCards (meta = propio autor) gap 40/48 + About Card 332 (About h2, fila Joined, rule, WRITES ABOUT con pills, postcard plate rotado con caption) → "Show all N stories" centrado → footer.
- Specs del explore verificadas en código: header padding [56,120,40,120] (`pt-14 px-[120px] pb-10`), avatar 116 stroke 2, Playfair 42/700, grid `gap-x-10 gap-y-12`, content `gap-12 pt-10 pb-[72px]`, about card `w-[332px]` con grain + crayon 1.5, plate `h-[170px] rotate-[1.5deg]`, caption Geist 11, 3 sparkles absolutos aria-hidden.
- Desviaciones (todas aceptadas previamente, no son hallazgos): stats reales "17 stories · 41 claps" en vez de followers/following; about card sin filas map-pin/website; Follow/Message disabled; textos y covers difieren (seed + posts e2e); "Joined June 2026" real desde `profiles.created_at` (el seed se creó hoy) en vez del "March 2024" del mock.

## Cambios requeridos

Ninguno.
