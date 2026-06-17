# Review — feature 49 `home_feed_tabs`

**Veredicto: APPROVED**

Worktree: `/Users/gustavo/repositories/my-blog/.claude/worktrees/suspicious-bhaskara-67f831`
Revisor: reviewer. Verificación independiente (lectura del código real + reproducción
ejecutable, sin fiarme del informe del implementer). Sin MCP pencil: fidelidad visual
contra las capturas del implementer (`progress/design-refs/impl-f49-*.png`) y el estilo
del "Latest" original (frame Home `ogQAa`, f6 aprobado).

---

## Acceptance uno por uno (evidencia archivo:línea)

### A1 — Tabs funcionales SSR + tab activo + Audio eliminada — CUMPLE
- Tabs como `TransitionLink` con `?feed=`: `src/components/ui/feed-tabs.tsx:11-15`
  (`/`, `/?feed=popular`, `/?feed=following`) + `TabLink` con `aria-current='page'`
  en el activo (`:23-45`). Subrayado `bg-accent-primary` 2px en el activo (`:39-42`),
  mismo dibujo que el "Latest" de la f6.
- Server component lee `searchParams` y corre la query correcta:
  `src/app/(main)/(home)/page.tsx:212-219` (`searchParams: Promise<{feed?...}>` →
  `parseFeedTab(feed)`), `resolveFeed` `:168-184` elige la query por tab.
- Default = Latest: `src/lib/feed-tab.ts:7-12` (`parseFeedTab` → `latest` si no es
  popular/following). Verificado por unit `feed-tab.test.ts:11-16`.
- **Audio ELIMINADA**: grep `audio` en `src/` y `e2e/` → solo comentarios, tests que
  verifican su AUSENCIA y `parseFeedTab('audio')→latest` (defensivo). NINGÚN literal
  'Audio' como tab/constante/render. El `FeedTabs`/`INACTIVE_TABS` inerte de la f6 se
  borró entero. Verificado por `feed-tabs.test.tsx:19-23` + `page.test.tsx:186-190` +
  `e2e/home.spec.ts:30`.

### A2 — Popular ordena por claps desc — CUMPLE
- `src/lib/queries/get-popular-posts.ts:20-41`: `select('${POST_SUMMARY_SELECT}, claps (count)')`,
  suma `clapTotal` en memoria (`:31-34`), `.sort` por `clapTotal` desc con empate →
  más reciente (`:35-39`). Molde idéntico a `getFeaturedPosts` (`get-featured-posts.ts:28-38`).
  Devuelve el shape de card (descarta `clapTotal`, `:41`) para encajar en `FeedGrid`.
- Verificado por int `get-popular-posts.int.test.ts:64-71` (orden por claps recalculado
  directo de las tablas, anti-flaky).

### A3 — Following (autores seguidos) + anon + sin-follows — CUMPLE
- `src/lib/queries/get-following-feed-posts.ts:19-40`: usa `getFollowingAuthorIds`
  de la f48 (`:24`, import `:3`), `.in('author_id', followingIds)` (`:34`), orden
  `published_at` desc (`:35`). Vacío (anon/sin follows) → `[]` sin tocar la DB (`:25`).
- anon → prompt sign-in coherente: `resolveFeed` `page.tsx:177` (`viewerId===null` →
  `emptyState:{variant:'anon'}` SIN llamar la query); `FollowingEmptyState`
  `page.tsx:190-199` reusa `EmptyState` (frame R13FeO) con icono `Users`, título
  "Stories from authors you follow" + Button "Sign in"→/signin.
- logueado sin follows → empty coherente: `page.tsx:178-181` (`posts.length===0` →
  `variant:'no-follows'`); `FollowingEmptyState` `:201-209` icono `UserPlus`,
  "Nobody here yet" + Button "Find writers"→/authors.
- `EmptyState` (`src/components/ui/empty-state.tsx`) es el componente real del frame
  System States R13FeO (no inventado): card surface-card, círculo accent-secondary +
  icono, título Playfair, texto Inter, acción por children.
- Verificado por `page.test.tsx:205-234` (anon prompt sin llamar query; sin-follows
  "Find writers"; logueado con follows usa `getFollowingFeedPosts(_, 'viewer-id')`) +
  int `get-following-feed-posts.int.test.ts:139-146` (anon→[], stranger sin follows→[]).

### A4 — CRÍTICO: completitud de filtros en las 3 variantes — CUMPLE
Las TRES variantes aplican `status='published'` + `visibility='public'` (f40) +
`published_at<=now()` (f41) + `archived_at IS NULL` (f46). Tabla abajo. **Ninguna
variante omite ningún filtro.** Cruzado con int-tests que insertan posts de control
(unlisted/futuro/archivado) y aseveran su ausencia.

### A5 — Cero hex + tests RTL + int + E2E — CUMPLE
- Cero hex fuera de globals.css: bloque 5 de `init.sh` OK + grep explícito en los 5
  archivos f49 → 0.
- RTL: `feed-tabs.test.tsx` (tabs activas por param, Audio ausente), `feed-tab.test.ts`
  (parse), `page.test.tsx:173-235` (popular/following/anon/sin-follows/Audio ausente).
- int: `get-popular-posts.int.test.ts` (3) + `get-following-feed-posts.int.test.ts` (5),
  ambos con los 3 filtros. Corridos AISLADOS por mí → 8 passed.
- E2E: `e2e/home.spec.ts:23-90` (cambio de tabs anon + Following logueado), 2 viewports.

---

## Tabla de filtros por variante (acceptance 4 — crítico)

| Variante | public (visibility='public') | fecha (published_at<=now) | archived (archived_at IS NULL) |
|---|---|---|---|
| **Latest** (`get-feed-posts.ts`) | ✅ `:26` `.eq('visibility','public')` | ✅ `:27` `.lte('published_at', now)` | ✅ `:28` `.is('archived_at', null)` |
| **Popular** (`get-popular-posts.ts`) | ✅ `:24` `.eq('visibility','public')` | ✅ `:25` `.lte('published_at', now)` | ✅ `:26` `.is('archived_at', null)` |
| **Following** (`get-following-feed-posts.ts`) | ✅ `:31` `.eq('visibility','public')` | ✅ `:32` `.lte('published_at', now)` | ✅ `:33` `.is('archived_at', null)` |

(Las tres además `.eq('status','published')`: Latest `:25`, Popular `:23`, Following `:30`.)

**Cruce con int-tests (posts de control insertados por owner desechable vía su sesión, RLS respetada):**
- Popular: `get-popular-posts.int.test.ts:142-147` — `expect(slugs).not.toContain` de
  `unlistedSlug`, `futureSlug`, `archivedSlug`. PASS.
- Following: `get-following-feed-posts.int.test.ts:121-127` — excluye unlisted/futuro/
  archivado DEL AUTOR SEGUIDO; `:114-119` además excluye el post público del autor NO
  seguido. PASS.

Conclusión A4: las tres variantes respetan los 3 filtros. Un post archivado/unlisted/
programado a futuro NO aparece en Popular ni en Following (ni en Latest). No hay omisión.

---

## Análisis del flaky e2e (DICTAMEN OBLIGATORIO — reproducido por mí)

El implementer marca `engagement.spec.ts:25` (f11) y `dashboard.spec.ts:105` (f46) como
flaky AJENOS (timeout 30s en `goto('/')` por contención de recursos en el arranque del
run completo). El mandato exige verificar que la f49 NO ralentizó el home `/` (que esos
specs cargan tras el signup: ambos hacen `Create account` → `await expect(page).toHaveURL('/')`).

**Análisis del costo añadido por la f49 al render de `/`:**
- El tab por defecto (Latest, sin `?feed=`) que cargan estos specs ejecuta EXACTAMENTE
  las mismas queries de datos que antes de la f49: `getFeaturedPosts` + `getFeedPosts`
  + `getBookmarkedPostIds` (`page.tsx:224-240`). `resolveFeed` con tab `latest` →
  `getFeedPosts` (`:183`), idéntica query.
- `getPopularPosts`/`getFollowingFeedPosts` solo corren con `?feed=popular|following`
  explícito (`:173-182`), que estos specs NO usan. No añaden trabajo al path por defecto.
- Único añadido al path por defecto: un `supabase.auth.getUser()` explícito (`:221`),
  pero `getBookmarkedPostIds` (`get-bookmarked-post-ids.ts:12`) ya llamaba `getUser`;
  el cliente `@supabase/ssr` server-side cachea `getUser` por request → coste ~nulo.
  Aun sin caché sería un round-trip de auth ligero, NUNCA una query pesada sobre `posts`.

**Reproducción ejecutable (mía):**
1. `init.sh --full` completo (mi run): bloque 12 E2E **VERDE**, exit code 0. Los flaky
   NO se reprodujeron en mi run completo.
2. `playwright test engagement.spec dashboard.spec --retries=0` (aislados):
   `engagement:25` PASS **4.7s**, `dashboard:105` PASS **5.5s** (6 passed, 4 skipped mobile).
3. `playwright test home.spec engagement.spec dashboard.spec --retries=0` (paralelo,
   compitiendo con el home de la f49): `engagement:25` PASS **7.7s**, `dashboard:105`
   PASS **8.0s**, + los 3 E2E nuevos de la f49 verdes ×2 viewports. **12 passed, 0 failed.**

**Dictamen:** ~5-8s frente al timeout de 30s, incluso en paralelo con el home modificado.
La f49 NO ralentizó ni rompió el home `/`. Los timeouts que vio el implementer en SU run
de `--full` son **flaky de paralelismo/arranque genuino** (compilación on-demand del
primer `next dev` con 5 workers), NO una regresión de la f49. Pasan aislados y en suite.
No bloquean. (Aparte: el fix del provider de View Transitions — ya revisado y aprobado en
`progress/review_flaky_a11y_focus.md` — ataca de raíz el flaky relacionado `a11y-seo.spec.ts:21`.)
Los AJENOS conocidos `a11y-seo.spec.ts:21` (f28) y `mobile-extended.spec.ts:76` (f46) no bloquean.

---

## Fidelidad visual (light + dark, 1440×900) — APROBADA

Sin MCP pencil: comparado contra el "Latest" original (frame Home `ogQAa`, f6 aprobado)
y las capturas del implementer en `progress/design-refs/impl-f49-*.png` (inspeccionadas).
- Frame base: Home `ogQAa` (f6). El estado activo de las tabs reusa el del "Latest".
- `impl-f49-latest-{light,dark}`: tab Latest activo (underline accent), fila
  `Latest / Popular / Following` SIN Audio, rule que rellena. Composición fiel: hero,
  featured, grid, newsletter, footer. Dark con tokens (surface/text/accent), sin hex roto.
- `impl-f49-popular-{light}`: tab Popular activo, feed REORDENADO (cards distintas arriba
  vs Latest) → el cambio de tab reordena vía SSR de verdad.
- `impl-f49-following-anon-{light,dark}`: tab Following activo, `EmptyState` (R13FeO):
  círculo accent-secondary + icono, título Playfair, texto Inter, Button "Sign in".
  Coherente light y dark.
- `impl-f49-following-logged-{light}`: tab Following activo, grid de stories de seguidos,
  empty desaparecido.
- Desviaciones: ninguna de layout/tipografía/color. Algunas cards muestran cover gris/
  negro = datos del seed mutados por runs E2E previos (no afecta composición). No bloquea.

---

## Checkpoints

- C1 (arnés completo): [x] `./init.sh --full` exit 0; los 4 base + 4 docs + husky presentes.
- C2 (estado coherente): [x] exactamente 1 feature `in_progress` (f49, la cierra el leader
  tras este APPROVED); `progress/current.md` describe la sesión activa.
- C3 (arquitectura): [x] queries en `lib/queries`, helper en `lib/`, `FeedTabs` en
  `components/ui` (puro, sin fetching), composición en `app/`. Cero hex fuera de
  globals.css. Cero imports de `@supabase/supabase-js` en componentes (usan
  `TypedSupabaseClient`). Sin console.log/TODO/any en producción.
- C4 (verificación real): [x] test colocado al lado de cada archivo nuevo de `src/`;
  lint+typecheck limpios; E2E en `e2e/home.spec.ts` ×2 viewports; `init.sh --full` verde
  ejecutado por el reviewer; fidelidad visual registrada arriba; unit 774 passed (>0).
- C5 (cierre limpio): [x] sin basura sin trackear (solo `progress/*.md`, `design-refs/*.png`
  y `src/` nuevos); `progress/current.md` al día.

---

## Verificación ejecutable (reproducida por el reviewer)

- `./init.sh --full` → **exit 0, VERDE de punta a punta**:
  - [OK] Cero hex fuera de globals.css
  - [OK] lint limpio · [OK] typecheck limpio
  - [OK] Unit: **131 files / 774 tests passed**
  - [OK] Supabase local arriba · [OK] Integración verde
  - [OK] Build de producción OK
  - [OK] **E2E verdes (bloque 12)**
- int f49 aislados: **8 passed** (Popular 3 + Following 5).
- unit f49 aislados: **19 passed** (parseFeedTab + FeedTabs RTL + page.test tabs/empty).
- E2E engagement+dashboard aislados (--retries=0): 6 passed (engagement:25 4.7s, dashboard:105 5.5s).
- E2E home+engagement+dashboard en paralelo (--retries=0): **12 passed / 0 failed**.

---

## Cambios requeridos
Ninguno. Los 5 acceptance se cumplen con evidencia. El filtrado crítico (A4) está completo
en las 3 variantes y cruzado con int-tests. El flaky e2e es de paralelismo genuino, no
regresión de la f49 (reproducido pasando aislado y en suite). Fidelidad visual aprobada
en light y dark. `./init.sh --full` verde de punta a punta.

**APROBADO.**
