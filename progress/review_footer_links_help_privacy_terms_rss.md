# Review — feature 55 `footer_links_help_privacy_terms_rss`

**Veredicto:** APPROVED

Revisión estricta con evidencia `archivo:línea` + verificación funcional real
(curl/xmllint/psql contra el stack local), no solo mocks. Solo la f55 está
`in_progress` (contador `feature_list.json`: 54 done / 1 in_progress / 0 pending
/ 0 blocked / 55 total). Las edits del working tree en
`transition-router-provider.tsx` y `view-transitions.spec.ts` son de **f54**
(pendiente de commit, ver `current.md`), ortogonales a esta review.

## Arranque — `./init.sh --full`

**VERDE A LA PRIMERA, exit 0**, sin re-correr (ningún flake de paralelismo se
disparó). Supabase local arriba durante toda la review.

```
4.  feature_list.json válido (55 features, 1 in_progress)   [OK]
5.  Cero literales hex fuera de globals.css                 [OK]
6.  Lint (neostandard)                                      [OK]
7.  Typecheck (tsc --noEmit)                                [OK]
8.  Tests unitarios   138 files / 833 tests                 [OK]
9.  Supabase local arriba                                   [OK]
10. Tests de integración                                    [OK]
11. Build de producción                                     [OK]
12. E2E (playwright)                                         [OK]
```

## Checklist de acceptance (feature 55)

### A1 — Footer: 4 controles cableados, 0 disabled, estilo intacto — PASS
- `src/components/layout/footer.tsx:13-17` Help/Privacy/Terms son
  `TransitionLink` a `/help`,`/privacy`,`/terms` (`:31-37`); RSS es
  `<a href='/feed.xml' type='application/rss+xml'>` (`:38-42`).
- Eliminados los `<button disabled>`, la nota A-003 y los `title="… not available
  yet"`. Mismo `LINK_CLASS = 'font-caption text-[13px] text-text-muted'`
  (`:11`), misma estructura `<nav aria-label='Footer'><ul>` y `gap-6` (`:29-30`):
  el estilo NO se degrada.
- `footer.test.tsx:17-43` afirma 0 botones, 4 links en orden con sus href, las
  clases de estilo, RSS con `type` y sin `title`. Verificado en runtime: `/help`
  renderiza **1** solo `<footer>` (no duplica chrome).

### A2 — /help /privacy /terms: 200, estáticas, metadata, tokens, idioma — PASS
- 200 los tres (`curl`): `/help 200`, `/privacy 200`, `/terms 200`.
- `generateMetadata` correcta: `help/page.tsx:46-51`, `privacy/page.tsx:54-59`,
  `terms/page.tsx:54-59` (title `X — gusblog` + description = intro).
- **Cero hex** fuera de globals.css (grep sobre los 3 page.tsx → 0; init.sh paso
  5 OK). Solo clases-token (`text-text-primary`, `bg-surface-card`,
  `shadow-featured`, `font-heading/body/caption`).
- **Fidelidad = molde /about** (no hay frame Pencil; NO aplica MCP): mismo hero
  (`flex flex-col items-center gap-[18px] px-[120px] pt-14`, kicker
  `font-caption text-xs tracking-[1.5px]`, h1 `font-heading text-[50px]`, intro
  `font-body text-[17px] text-text-secondary`) idéntico a `about/page.tsx:101-112`;
  mismas card de FAQ que las Value Cards (`bg-surface-card bg-blend-multiply
  shadow-featured`). Idioma/registro inglés literario honesto, coherente con
  /about (reusa "no pop-ups, no autoplay", "comments are letters").
- `<main id='main' tabIndex={-1}>` en las 3 (skip-link/foco), el `(main)/layout`
  aporta nav+footer (`(main)/layout.tsx:27-39`) — las páginas NO los duplican
  (verificado: 1 `<main id=main>`, 1 `<footer>` en `/help`).
- Build: las 3 salen `ƒ` (dynamic) **igual que /about**, porque el layout `(main)`
  lee cookies para la sesión del nav; el contenido de la página es estático. No
  es regresión.

### A3 — /feed.xml: RSS 2.0, Content-Type, absoluteUrl, getFeedPosts, escaping — PASS
- `curl -I`: `200`, `content-type: application/rss+xml; charset=utf-8`,
  `cache-control: public, max-age=3600, stale-while-revalidate=86400`.
- `xmllint --noout` → **WELL-FORMED** contra el seed real (27 items, posts en
  español con acentos).
- RSS 2.0: `<rss version="2.0" xmlns:dc=… xmlns:atom=…>` + `<channel>` con
  title=SITE_NAME, link=SITE_URL, description=SITE_DESCRIPTION (`route.ts:50-57`)
  y `<atom:link rel="self">`. Cada `<item>` con title/link/guid/description/
  pubDate(RFC-822 vía `toUTCString`)/dc:creator (`route.ts:37-43`).
- Usa `getFeedPosts` + `absoluteUrl` + SITE_* (`route.ts:1-5,28,48,53-55,63-65`).
- **Escaping**: `escapeXml` (`src/lib/xml.ts`, `&` primero, escapa `& < > " '`)
  envuelve **TODO** lo interpolado — title, link, guid, description, dc:creator,
  y los metadatos de canal (`route.ts:35,38-41,53-57`). pubDate viene de
  `toUTCString` (formato fijo seguro). Test con `Tom & Jerry <best friends>`
  (`route.test.ts:91-107`) verifica `&amp;`/`&lt;`/`&gt;`.

### A3-bis — SEGURIDAD/PRIVACIDAD (crítico) — PASS
- `getFeedPosts` (`get-feed-posts.ts:22-31`) filtra `status='published'` +
  `visibility='public'` + `published_at<=now()` + `archived_at IS NULL`.
- **Verificado empíricamente contra la DB local** (psql): hay 2 posts published
  que DEBEN excluirse — `e2e-scheduled-comet…` (future) y
  `e2e-unlisted-lighthouse…` (unlisted). **Ninguno aparece en el feed servido**
  (0 ocurrencias cada uno). Control positivo: el post público más reciente
  (`e2e-preview-lighthouse…`) SÍ aparece. No hay fuga de unlisted/programados/
  archivados.

### A4 — Sitemap + rel=alternate — PASS
- `/help`,`/privacy`,`/terms` en `sitemap.ts:27-29` (priority 0.3–0.4, yearly).
  `/feed.xml` correctamente fuera (es recurso, no página).
- `rel=alternate` del feed en `layout.tsx:34-38`; emitido en runtime en el
  `<head>`: `<link rel="alternate" type="application/rss+xml"
  href="http://localhost:3000/feed.xml"/>`.

### A5 — Tests significativos — PASS
- `footer.test.tsx` reescrito (5 casos: landmark, logo, 4 links+href / 0
  botones, RSS recurso, copyright) — no cosmético.
- `xml.test.ts` (5 casos: 5 chars, orden de `&`, título realista, intacto, vacío).
- `route.test.ts` (7 casos: Content-Type, Cache-Control, canal RSS 2.0, item
  completo, escaping `&`/`<`, omite item sin pubDate, excerpt null). Estructura
  + escaping reales.
- `help/privacy/terms/page.test.tsx` (4 c/u: hero, `<main id=main tabIndex=-1>`,
  secciones/headings, generateMetadata).

### A6 — Sin dependencias nuevas, sin cambios de esquema — PASS
- `git diff HEAD` de `package.json` y `pnpm-lock.yaml`: **vacío**.
- `git diff HEAD` de `supabase/`: **vacío**. Solo se tocó `src/`.

## Conventions / architecture / CHECKPOINTS

## Checkpoints
- C1 (arnés completo, init.sh exit 0): [x] — init.sh --full exit 0.
- C2 (estado coherente, ≤1 in_progress, done con tests): [x] — 1 in_progress (f55).
- C3 (capas, cero hex, sin supabase-js directo, sin console.log, lockfile pnpm):
  [x] — feed en `app/feed.xml/route.ts` usa `lib/queries` + `lib/supabase/server`
  (capa correcta); pages solo componen; cero hex; 0 `console.log`/TODO; sin
  lockfiles npm/yarn.
- C4 (tests colocados, lint+typecheck limpios, E2E+--full, fidelidad): [x] —
  cada archivo nuevo con test al lado; lint/tsc OK; init.sh --full verde;
  fidelidad = consistencia /about + tokens (sin frame Pencil → MCP no aplica,
  documentado).
- C5 (sesión limpia): [x] — sin archivos sospechosos; los untracked son `src/`
  de la feature + `progress/*.md` legítimos.

## Fidelidad visual (features de UI)
**APROBADA (por consistencia, sin frame Pencil para estas rutas)**
- No existe frame Pencil para /help /privacy /terms → la fidelidad se evalúa como
  consistencia 1:1 con el molde de `/about` (hero, tipografía, tokens, cards) +
  cero hex. Verificado clase a clase contra `about/page.tsx`. MCP Pencil no
  aplica (sin screenshot de referencia que comparar).
- El footer no degrada su estilo (mismas clases/estructura; solo button→a/Link).
- Desviaciones: ninguna evidente.

## Cambios requeridos
Ninguno.

VERDICT: APPROVED
