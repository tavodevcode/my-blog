# Review — feature 6 (home_feed)

**Veredicto:** APPROVED

> Reviewer, 2026-06-11. Sin acceso al MCP pencil en esta sesión: fidelidad
> visual verificada contra `progress/design-refs/{yKEKm.png, OCTnb.jpeg,
> W4saxa.png, eqcW9.png}` + specs exactas de `progress/explore_home_feed.md`.
> Captura propia: `progress/design-refs/review-f6-home-full.png` (1440,
> full-page, dev server + Supabase local seedeado). La comparación final
> contra el frame completo `ogQAa` la hace el leader vía pencil antes de
> cerrar.

## Checkpoints

- C1: [x] — 4 archivos base + 4 docs + `.husky/pre-commit` presentes
  (init.sh los verifica); `./init.sh` exit 0 re-ejecutado por el reviewer.
- C2: [x] — exactamente 1 feature `in_progress` (la 6, correcto: NO está
  marcada done); features done con tests verdes (re-ejecutados con `--full`:
  78 unit + int + e2e); `progress/current.md` describe solo la sesión activa.
- C3: [x] — capas respetadas: `PostCard`/`FeedGrid`/`NewsletterForm` en
  `components/ui/` son puros (post por props con interface estructural
  propia, cero fetching, cero Supabase); `'use client'` solo en las dos
  hojas con interactividad real (`feed-grid.tsx` useState, `newsletter-form.tsx`
  preventDefault) — la page y `PostCard` siguen siendo Server Components;
  `(main)/page.tsx` solo llama `getFeaturedPosts`/`getFeedPosts` vía
  `createClient` de `lib/supabase/server` y compone. Cero hex fuera de
  globals.css (init.sh; la doble sombra del Featured entró como
  `--shadow-featured` en el `@theme`, único lugar permitido). Cero imports
  de `@supabase/supabase-js` fuera de `src/lib/` (grep). Sin console.log ni
  TODOs (grep en src/ y e2e/). Único lockfile: `pnpm-lock.yaml`. Sin
  migraciones nuevas (RLS de la f4 intacta; `POST_SUMMARY_SELECT` solo añade
  `content` al select). `ejemplo-harness-subagentes-main/`,
  `my-blog.ui.lib.pen` y los route groups `(main)`/`(auth)` intactos
  (git status limpio para todos ellos).
- C4: [x] — tests colocados al lado de todo lo nuevo, con asserts reales:
  `reading-time.test.ts` (5: mínimo 1 min, redondeo 440→2/550→3, vacío,
  whitespace multilínea, label "2 min read"), `format-date.test.ts`,
  `post-card.test.tsx` (6: article+heading+pill+excerpt; **1 solo link** con
  nombre accesible = título y href `/post/[slug]`; meta "Jun 4 · 2 min read"
  con avatar width 28; clases Playfair 24/700 e Inter 14; fallback
  `surface-secondary` sin `<img>`; sin published_at solo reading time),
  `feed-grid.test.tsx` (3: máx. 6 iniciales, expansión con userEvent y
  desaparición del botón al agotarse, sin botón con ≤6),
  `newsletter-form.test.tsx` (4: label accesible + type=email, submit
  disabled con title, Enter sin éxito falso, outline crayon aria-hidden),
  `page.test.tsx` reescrito (6: hero con CTAs `#latest`/`/signup`, featured
  con pill `bg-accent-primary` y link al post, 6 articles + Show more +
  `getFeedPosts` llamado 1 vez, tabs inactivos SIN button/link, newsletter
  labeled + disabled, sin featured no se renderiza la sección),
  `tag-pill.test.tsx` y styleguide extendidos para `tone='featured'`.
  Lint y typecheck limpios. `pnpm test:unit`: 15 files / 78 tests verdes.
  E2E `e2e/home.spec.ts` en `e2e/` (h1 del hero + ≥3 `<article>` + ≥3 links
  `a[href^="/post/"]`), corre en desktop-1440 y mobile-390; el reviewer pasó
  **`./init.sh --full` completo en verde** (supabase status, test:int,
  build de producción, e2e). Veredicto de fidelidad visual: abajo.
- C5: [x] — sin archivos sospechosos: los PNG/JPEG nuevos viven en
  `progress/design-refs/` (mismo patrón que features 1-3); `e2e/smoke.spec.ts`
  borrado limpiamente (probaba el placeholder del bootstrap, sustituido por
  `home.spec.ts`); `history.md` tiene entrada por la última sesión cerrada
  (f3) — la de la f6 se añade al cerrar; estado de la f6 correcto
  (`in_progress` hasta este veredicto + verificación final del leader).

## Verificación ejecutada por el reviewer

- `./init.sh` → verde (incluido en el run de abajo, secciones 1-8).
- `./init.sh --full` → **verde de punta a punta**: lint, typecheck, 78 unit,
  Supabase local arriba, tests de integración, build de producción y E2E.
- **Orden real del feed contra la DB** (psql del stack local):
  `select title from posts where status='published' order by published_at
  desc limit 20` devuelve "Doce horas en un tren nocturno", "Aprender a
  irse", "Sobre el ritmo", "Despacio también es una dirección", "Cómo
  termina un cuento", "La memoria de los lugares", … — el HTML servido por
  `/` renderiza exactamente esos 6 primeros, en ese orden (h3 extraídos del
  SSR). ✓
- **Destacado real**: suma de claps por post en la DB → "Esquinas" (20) >
  "El río recuerda" (17) > resto; la sección Featured renderiza "Esquinas"
  vía `getFeaturedPosts(supabase, 1)`. ✓
- **"Show more stories" en el browser real** (Playwright headless, 1440):
  6 → click → 12 → click → 18 → click → 20 articles y el botón **desaparece**
  (seed: 21 published, `getFeedPosts` default 20). Expansión honesta de lo
  ya cargado, sin paginación falsa. ✓
- **Newsletter en el browser real**: Enter en el input no navega ni recarga
  (url sigue `/`), Subscribe `disabled` con title. Sin fake success. ✓
- Damero visible en 2-3 covers: verificado con `sips -g hasAlpha` →
  `hasAlpha: no` en `generated-1781130658310.png` — el patrón está PINTADO
  en el asset del seed (f4), no es el fallback del PostCard. No atribuible
  a la f6. ✓

## Fidelidad visual (1440, sección a sección)

**APROBADA**

- Frames comparados: Hero `yKEKm`, Featured Card `OCTnb`, Post Card `W4saxa`,
  Newsletter `eqcW9` (refs del leader) vs
  `progress/design-refs/review-f6-home-full.png` (captura propia, 1440×2726).
- **Hero**: kicker pill accent-secondary con sparkles + "New stories every
  morning"; título Playfair 58/700 en 2 líneas con el mismo quiebre
  ("Stories worth slowing / down for"); sub Inter 17 a 480px; CTAs
  primary/secondary con crayon; trust line con feather accent-primary;
  ilustraciones 220×260 (zorro izq. / oso der., como el ref) rotadas ∓2° con
  stroke+sombra crayon. Paddings [72,64,48,64] verificados en código
  (`pt-[72px] px-16 pb-12`). ✓
- **Featured**: card radius-xl, grain multiply + `--shadow-featured` (doble
  sombra del .pen); imagen 560×414 izquierda; pills "Featured"
  (accent-primary) + topic; título Playfair 36 lh 1.18; excerpt Inter 16;
  meta Avatar 32 + dot 3px + "fecha · min read" Geist 13; "Read the story"
  secondary → `/post/esquinas`. Padding sección [24,120,64,120] y contenido
  [40,48] verificados en código. Texto/imagen difieren (seed), composición
  idéntica al ref. ✓
- **Feed**: tabs "Latest" activo (Geist 14/600 + subrayado 2px
  accent-primary) y Popular/Following/Audio muted como texto plano + rule
  border-subtle fill; grid 3 col gap 40/48; cada card calca W4saxa (cover
  220 radius-xl, TagPill, Playfair 24 lh 1.2, Inter 14 lh 1.55, Avatar 28 +
  Geist 13 + dot + "Jun 1 · 1 min read" — recorte ampliado verificado);
  "Show more stories" secondary centrado con pt 12. Padding sección
  [0,120,72,120] y gap 36 verificados en código. ✓
- **Newsletter**: card accent-secondary + grain + stroke/sombra crayon; mail
  plates 200×215 rotadas ∓2°; kicker "THE SUNDAY LETTER" sobre surface-card
  con mail accent-primary; título Playfair 32; sub Inter 15 a 460px; input
  320×43 blanco con outline crayon (path exacto del Search Pill, viewBox
  320×44, stroke 1.3, preserveAspectRatio none) + Subscribe primary; trust
  line Geist 12; 4 sparkles absolutos aria-hidden en las posiciones del .pen.
  Padding [0,120,80,120] verificado en código. ✓
- **Desviaciones: ninguna evidente atribuible a la f6.** Tres observaciones
  no bloqueantes:
  1. Damero pintado en 2-3 covers del seed (asset de la f4, `hasAlpha: no`
     verificado). Sugerencia para el leader: anotar regeneración de esos
     assets como deuda de la f4.
  2. El punto flotante en el borde izquierdo de la captura es el indicador
     de Next.js dev tools, no parte de la página.
  3. Altura de botones crayon ~49px vs 42 del .pen: heredada del Button de
     la f2, ya documentada como no bloqueante en el review de la f3.

## Observaciones no bloqueantes

1. Seed = 21 posts published pero `getFeedPosts` default = 20: el post más
   antiguo no aparece nunca, ni expandiendo. Coherente con la decisión del
   explore ("expandir client-side los ya cargados", sin paginación de
   servidor en la f6) y documentado por el implementer; cuando exista
   paginación real conviene revisitarlo.
2. `content` completo viaja ahora en todos los listados solo para calcular
   el reading time. Decisión documentada en `post-summary.ts` y razonable
   para el volumen actual; si el payload crece, un campo precalculado o un
   `char_count` en DB sería más barato.

## Cambios requeridos

Ninguno.
