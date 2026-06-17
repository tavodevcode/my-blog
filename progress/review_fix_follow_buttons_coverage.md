# Review — feature 52 `fix_follow_buttons_coverage`

**Veredicto:** APPROVED

Revisión independiente del reviewer. Cada acceptance verificado contra el código
real (archivo:línea) y con `./init.sh --full` ejecutado por el reviewer tras
`pnpm db:reset` (estado determinista).

---

## Checklist por acceptance (evidencia archivo:línea)

### A1 — 3 sitios cableados con el FollowButton real (f48), sin botones inertes — [x]
Los 3 montan `<FollowButton>` (mismo componente del perfil, `follow-button.tsx`,
props `authorId/authorUsername/authorName/initialFollowing`), que llama a
`followAuthorAction`/`unfollowAuthorAction` (`src/lib/actions/follow.ts:22,45`):
- `/authors`: `src/components/ui/author-directory-card.tsx:107`
- `/search`: `src/components/ui/author-result-card.tsx:89`
- bio del artículo: `src/components/ui/post-article.tsx:261`

Ya no quedan `<Button disabled>` en esos 3 componentes (grep: 0). El title
`'Following authors is not available yet'` eliminado de `src/` (grep: 0). Los
comentarios "sin backend de follows / disabled honesto" en producción
reescritos (los únicos hits restantes son descripciones de TEST que asertan que
el viejo comportamiento ya NO existe). Cero hex inline en los 7 archivos tocados.

### A2 — Estado de follow correcto (lote en /authors y /search; isFollowing en la bio) — [x]
- **Lote, sin N+1:** `authors/page.tsx:39-43` resuelve `viewerId`
  (`auth.getUser`) y, en un único `Promise.all`, `getAuthorsDirectory` +
  `getFollowingAuthorIds(viewerId)` → `Set` (`:43`); cada card recibe
  `isFollowing={followingSet.has(author.id)}` (`:82`). Un solo
  `getFollowingAuthorIds` por página, no por card.
- `search/page.tsx:75-79`: `viewerId` + `getFollowingAuthorIds` SOLO si
  `authors.length > 0` (sin autores no toca la DB), `Set` → `isFollowing` por
  card (`:128`). Mismo criterio que `getBookmarkedPostIds`.
- **Bio (un autor):** `post/[slug]/page.tsx:131-140` resuelve `viewerId` y añade
  `isFollowing(supabase, viewerId, post.author.id)` al `Promise.all`; pasa
  `viewerFollowing` a `PostArticle` (`:158`).
- **id del autor en get-post-by-slug:** `get-post-by-slug.ts:7` añade `id` al
  embed `author:profiles!...(id, username, ...)` (única línea de la query
  tocada). `PostDetail` deriva del retorno → expone `author.id`.
  `ArticlePost.author.id` (`post-article.tsx:38`) lo propaga.
  Int-test: `get-post-by-slug.int.test.ts:20-21` asserta `author.id` string
  no vacío. **181 int tests verdes** (ejecutado por el reviewer).

### A3 — Reglas UX (propio viewer oculto, z-10/stretched-link, responsive, anon) — [x]
- **Propio viewer:** misma expresión que el perfil
  (`author-profile-header.tsx:60` `viewerId !== null && viewerId === author.id`):
  cards `:55,:105` (`!isOwnCard`), bio `post-article.tsx:74,260` (`!isOwnPost`).
  Cubierto por tests RTL (card propia → sin botón; page con viewer = autor → su
  card no ofrece Follow, las demás sí).
- **z-10 / stretched-link:** el FollowButton se envuelve en
  `<span className='z-10 ...'>` (directory `:106`, search `:88`), por encima del
  stretched link (`after:inset-0` del nombre). Al ser `<button>` (no el link) su
  click no navega. **E2E lo demuestra**: `follow.spec.ts:109`
  `expect(page).toHaveURL('/authors')` tras pulsar Follow en la card.
- **Responsive intacto:** `max-md:hidden` movido al wrapper del Follow en
  directory/search (no se tocó ningún breakpoint); la bio nunca tuvo
  `max-md:hidden` y sigue sin tenerlo (Follow visible en mobile, fiel a Dl9kl).
- **Anon → /signin:** barrera reusada de la f48 (`follow.ts:28,51` `redirect`).
  E2E: `follow.spec.ts:70-72`.

### A4 — Cambio en el test de la f48: AISLAMIENTO legítimo, no debilita cobertura — [x]
Diff de `e2e/follow.spec.ts` revisado línea a línea. La **lógica de aserción NO
cambia**: sigue el conteo ABSOLUTO de followers (`before + 1`,
`follow.spec.ts:56`), el ciclo completo Follow→Following→reload→persist→
unfollow→Follow y el anon→/signin. El ÚNICO cambio es parametrizar el autor por
`testInfo.project.name` (desktop=`mayalinde`/Maya Linde, mobile=`tomasrey`/Tomás
Rey) + email único por project (`:16-19,22-23`).
Causa raíz real: con `fullyParallel`, los 2 projects corrían el mismo test sobre
la MISMA DB siguiendo al MISMO autor y asertando su contador absoluto → race.
Quedaba enmascarado por estado acumulado entre corridas; el `db:reset` limpio lo
expuso. El fix es aislamiento puro (cada project muta un autor del seed distinto
que ningún otro E2E toca), no debilita la verificación ni oculta bug alguno.
**Confirmado por el reviewer**: `follow.spec.ts:21` PASA en desktop-1440 Y
mobile-390 corriendo en paralelo tras `db:reset` (ver "Verificación ejecutada").

### A5 — Cero hex fuera de globals.css; sin cambios de esquema — [x]
- `./init.sh` check "Cero literales hex fuera de globals.css" → [OK]; grep manual
  en los 7 archivos tocados → 0.
- **Sin migración nueva:** `git status supabase/` vacío; sólo está la migración
  de follows de la f48 (`20260616160000_follow_system.sql`). `database.types.ts`
  NO modificado. `get-post-by-slug.ts` cambió 2 líneas (sólo el select), nada de
  esquema. El backend de follows es el de la f48 intacto.

---

## Confirmación batch (no N+1)
`getFollowingAuthorIds` se llama UNA vez por página (`authors/page.tsx:41`,
`search/page.tsx:78`), construye un `Set` y cada card consulta `set.has(id)` en
memoria. La bio usa `isFollowing` (un solo autor, un solo round-trip). Anon →
`getFollowingAuthorIds`/`isFollowing` devuelven `[]`/`false` sin tocar la DB
(guarda f48, `get-following.ts:16,51`). Sin consultas por card.

## Confirmación z-10 / stretched-link
Wrapper `z-10` sobre el link estirado; botón nativo no dispara navegación.
Asegurado por E2E (`follow.spec.ts:109`, URL sigue en `/authors`) y por test RTL
(`author-directory-card.test.tsx:93-95`, wrapper `span.z-10` con `max-md:hidden`).

## Confirmación del cambio de aislamiento del test f48
Legítimo (ver A4). El reviewer lo corrió en ambos projects en paralelo → verde.

---

## Verificación ejecutada por el reviewer

Tras `pnpm db:reset` (7 migraciones, ninguna de f52 → sin cambio de esquema):

`./init.sh --full` — **TODO VERDE**:
```
5. Tokens sin hex fuera de globals.css ─ [OK]
6. Lint (neostandard) ─ [OK]
7. Typecheck ─ [OK]
8. Tests unitarios ─ [OK]  Test Files 131 passed (131) · Tests 788 passed (788)
9. [full] Supabase local ─ [OK]
10. [full] Tests de integración ─ [OK]   (181 passed / 38 files, corrido aparte)
11. [full] Build de producción ─ [OK]
12. [full] E2E (playwright) ─ [OK] verdes (0 fallos en esta corrida)
```
Nota: en esta corrida los flaky AJENOS conocidos (a11y-seo:21, mobile-extended:76,
engagement:25, dashboard:105) también pasaron → 0 fallos E2E. Ningún fallo de la
f52.

Follow específico en AMBOS projects tras `db:reset`:
```
pnpm exec playwright test e2e/follow.spec.ts e2e/authors.spec.ts
→ 7 passed, 1 skipped
  ✓ [desktop-1440] follow.spec.ts:21 (perfil)         ✓ [mobile-390] follow.spec.ts:21 (perfil)
  ✓ [desktop-1440] follow.spec.ts:84 (directorio)     - [mobile-390] follow.spec.ts:84 (skip: solo-desktop)
  ✓ authors.spec.ts:7 / :52 en ambos projects
```
El test del perfil de la f48 (conteo absoluto) verde en los DOS projects en
paralelo → el fix de aislamiento resuelve la race.

---

## Fidelidad visual (feature de UI)
**APROBADA**
- La feature **reusa el FollowButton del perfil** (frame n48PY), ya verificado
  visualmente en la f48; no introduce diseño nuevo (`docs/verification.md`: la
  verificación visual aplica al diseño nuevo).
- Capturas reales del dev server (Playwright) revisadas por el reviewer:
  `progress/design-refs/impl-f52-{authors-card,search-author,article-bio}.png`.
  En las 3, el Follow es el mismo botón primary terracota con efecto crayon y
  radius-full, bien posicionado (centrado bajo stats en la card del directorio;
  a la derecha en search y en la bio) y SIN romper el layout de la card/bio.
- Desviaciones: ninguna evidente.
- (Las MCP tools de Pencil no estaban disponibles; al ser reuse de un componente
  ya verificado contra n48PY, la evidencia ejecutable de las capturas es
  suficiente para esta feature.)

---

## Cambios requeridos
Ninguno.
