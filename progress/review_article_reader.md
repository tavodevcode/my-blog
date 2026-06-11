# Review — feature 7 `article_reader`

**Veredicto:** APPROVED

> Reviewer, 2026-06-11. Sin acceso MCP pencil en esta sesión: fidelidad
> visual contra `progress/design-refs/b7LwnQ.jpeg` + specs de
> `progress/explore_article_reader.md`, con captura propia. La comparación
> final vía pencil la hace el leader.

## Verificación ejecutada (por el reviewer, no de oídas)

- `./init.sh` → **verde**: arnés completo, cero hex fuera de globals.css,
  lint limpio, typecheck limpio, **17 files / 94 tests unit verdes**.
- `./init.sh --full` → **verde**: Supabase local arriba, tests de
  integración verdes, build de producción OK, **E2E verdes** (incluye
  `e2e/article.spec.ts` y `home.spec.ts` sin regresiones).
- Captura propia: `progress/design-refs/review-f7-article-full.png`
  (full-page 1440 sobre `/post/el-rio-recuerda`) + crops de header y foot.
- Datos contra la DB real (psql a Supabase local): el render de
  `/post/el-rio-recuerda` corresponde 1:1 al seed —
  título "El río recuerda", excerpt "Un río no olvida su cauce antiguo…",
  autora Maya Linde, topics Essays+Nature (header 1 pill Essays, foot 2
  pills; los 3 Essays extra del HTML son las cards de More Stories),
  3 párrafos del `content` presentes (verifiqué 1º y 3º literal),
  byline "Jan 5, 2026 · 1 min read" = `published_at` 2026-01-05 con año.
- Relacionados contra la DB: los 3 published más recientes de Essays
  excluyendo el actual son `doce-horas-en-un-tren-nocturno`,
  `la-memoria-de-los-lugares`, `el-te-de-las-cinco-menos-cuarto` — son
  EXACTAMENTE los 3 PostCards renderizados. Lógica en
  `src/lib/related-posts.ts` (util pura, exclusión + relleno sin duplicar)
  con 5 tests unit que cubren topic-prioridad, relleno, exclusión desde el
  feed, < 3 candidatos y count custom.
- 404 real: `curl -w "%{http_code}" /post/este-slug-no-existe-jamas` →
  **404** (vía `notFound()` en la page); `/post/el-rio-recuerda` → 200.

## Checkpoints

- C1: [x] — 4 archivos base + 4 docs + husky presentes; `./init.sh` exit 0.
- C2: [x] — solo la f7 `in_progress`; features done con tests verdes
  (--full completo); `progress/current.md` describe la sesión activa.
- C3: [x] — capas respetadas: `post-article.tsx` es ui pura (props, cero
  fetching, shape `ArticlePost` desacoplado de Supabase), la page solo
  compone queries existentes + util pura; cero hex fuera de globals.css
  (grep propio + init.sh); cero `@supabase/supabase-js` en componentes;
  sin console.log ni TODOs sueltos; único lockfile `pnpm-lock.yaml`;
  `ejemplo-harness-subagentes-main/` y `my-blog.ui.lib.pen` intactos
  (git status limpio en ambos).
- C4: [x] — tests colocados: `post-article.test.tsx` (9, incluye byline con
  año, párrafos por `\n\n`, pills sin link, Follow único botón disabled con
  title, iconos aria-hidden), `related-posts.test.ts` (5),
  `format-date.test.ts` (+2 de `withYear`, formato y UTC); lint/typecheck
  limpios; E2E en `e2e/article.spec.ts` y `./init.sh --full` pasado por el
  reviewer; veredicto visual abajo; 94 unit > 0 y verdes.
- C5: [x] — sesión aún abierta (el cierre lo hace el leader): los archivos
  sin trackear son los artefactos de la f7 que siguen la convención del
  repo (`progress/*.md`, `progress/design-refs/*` se commitean al cierre,
  como en f3/f6); `progress/history.md` tiene la entrada de la f6; la f7
  está en su estado correcto (`in_progress`, NO marcada done).

## Criterios específicos F7

1. **Render fiel + datos reales:** ✓ (ver verificación psql arriba).
   Tipografía: h1 `font-heading` (Playfair) 48/700 lh 1.15 centrado, body
   `font-body` (Inter) 17 lh 1.7, byline `font-caption` (Geist) 14/600 + 13.
2. **Reading time reutilizado:** ✓ `post-article.tsx:7` importa
   `readingTimeLabel` de `src/lib/reading-time.ts` (f6); cero duplicados
   (único `readingTime*` del repo). `format-date.ts` parametrizada con
   `{ withYear }` vía `Intl` nativo, call sites de cards intactos, +2 tests,
   sin dependencia nueva (package.json sin cambios).
3. **404:** ✓ probado con curl (status real 404) + E2E + cubierto por
   `getPostBySlug` que filtra `status = 'published'` (drafts → null → 404).
4. **Relacionados:** ✓ lógica y render verificados contra la DB; 3 cards
   distintas del post actual; `FEED_CANDIDATES = 7` razonado en comentario.
5. **Honestidad UI:** ✓ iconos byline en contenedor `aria-hidden` SIN
   botones muertos (test verifica que Follow es el ÚNICO button);
   Follow `disabled` + `title='Following authors is not available yet'`
   (patrón Subscribe f6); "Browse all essays" → `href='/#latest'` verificado
   en HTML real y E2E; TagPills del foot sin link (test:
   `queryAllByRole('link')` → 0 dentro del artículo).
6. **E2E:** ✓ 3 tests: home → click PostCard → URL `/post/[slug]` + h1 con
   el título; artículo del seed (byline con año, More stories, href del
   link); slug falso → status 404. **Skip mobile legítimo:** solo el test
   del click desde la home, anotado en el spec con la razón (home no
   responsive hasta la f21) y la acceptance de la f21 incluye explícitamente
   "E2E mobile-390: home -> artículo -> signin" — la cobertura no se pierde,
   se difiere a su feature. Los otros 2 tests corren en ambos projects.
7. **Higiene:** ✓ init.sh + --full verdes ejecutados por mí; cero hex; cero
   supabase-js en componentes; `.pen` y `ejemplo-harness-subagentes-main/`
   intactos; f7 NO marcada done.

## Fidelidad visual (UI)

**APROBADA**

- Frame comparado: Article Reader `b7LwnQ` (vía `b7LwnQ.jpeg`, frame
  completo 1x) a 1440×900 full-page →
  `progress/design-refs/review-f7-article-full.png` + crops de header/foot.
- Sección a sección:
  - Header: TagPill del topic, título Playfair 48/700 centrado, excerpt
    centrado width 600 `text-secondary`, byline space-between (Avatar 44 +
    nombre + "Jan 5, 2026 · 1 min read" muted; bookmark/share/ellipsis 20
    a la derecha). ✓
  - Hero 860×460 `rounded-xl` con `--shadow-featured`. ✓
  - Body 720 Inter 17/1.7 gap 28. ✓
  - Foot: divider `border-subtle`, pills de todos los topics, bio card
    (`surface-card` + grain multiply, shadow-featured, padding 28/32,
    Avatar 64, nombre Playfair 20/700, bio Inter 14, Follow secondary). ✓
  - More Stories full-bleed `surface-card` padding [40,120,96,120],
    "More stories like this" Playfair 30/700 + "Browse all essays →"
    accent-primary, 3 PostCards. ✓
- Desviaciones: **ninguna evidente** más allá de las 2 YA aceptadas por el
  leader (pull quote/subheading = contenido demo no reproducible con el
  seed plano; footer global del layout `(main)` tras More Stories).

## Cambios requeridos

Ninguno.

## Notas no bloqueantes (para el leader)

- El dev server del implementer seguía corriendo en :3000 (PID 78543); lo
  usé para la verificación y lo maté al terminar (puertos 3000/3001 libres).
- `pnpm dev` avisa de lockfiles múltiples (worktree vs raíz del repo):
  artefacto del worktree de Claude, no del código de la f7.
