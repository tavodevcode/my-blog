# Impl — Feature 52 `fix_follow_buttons_coverage`

> Cablear los 3 botones Follow que la f48 dejó inertes (`<Button disabled>`),
> reusando el `FollowButton` real (f48) y las acciones `followAuthor`/
> `unfollowAuthor`. Sin cambios de backend ni de esquema.

Estado: implementación COMPLETA, `./init.sh --full` verde salvo flaky ajeno
conocido. **La feature queda `in_progress`** (no la marco `done`; pendiente del
reviewer).

---

## 1. Los 3 sitios cableados (archivo:línea)

| # | Sitio | Componente (antes → ahora) | Estado de follow |
|---|---|---|---|
| 1 | Directorio `/authors` | `src/components/ui/author-directory-card.tsx` `<Button disabled>` (era ~89) → `<FollowButton>` (`:107`) | **lote** |
| 2 | Búsqueda `/search` | `src/components/ui/author-result-card.tsx` `<Button disabled>` (era ~71) → `<FollowButton>` (`:89`) | **lote** |
| 3 | Bio del artículo `/post/[slug]` | `src/components/ui/post-article.tsx` `<Button disabled>` (era ~245) → `<FollowButton>` (`:261`) | **`isFollowing`** (un autor) |

Reusan tal cual el `FollowButton` de la f48 (`src/components/ui/follow-button.tsx`,
props `authorId`/`authorUsername`/`authorName`/`initialFollowing`). El `Button`
disabled y su `title='Following authors is not available yet'` se eliminaron de
los 3 (grep `Following authors is not available yet` en `src/` → 0). El import
`Button`, ya sin uso, se quitó de los 3 componentes.

---

## 2. Cómo resolví el estado de follow

### Lote — `/authors` y `/search`
Patrón pedido: un solo `getFollowingAuthorIds(viewerId)` por página → `Set` →
`isFollowing = set.has(author.id)`. Sin N+1.

- **`src/app/(main)/authors/page.tsx`**: resuelve `viewerId` con
  `supabase.auth.getUser()` y, en `Promise.all`, `getAuthorsDirectory` +
  `getFollowingAuthorIds(viewerId)`. Pasa a cada `AuthorDirectoryCard`:
  `viewerId` e `isFollowing={followingSet.has(author.id)}`.
- **`src/app/(main)/search/page.tsx`**: resuelve `viewerId`; el
  `getFollowingAuthorIds` solo se consulta `authors.length > 0` (sin autores en
  los resultados ni se toca la DB), mismo criterio que `getBookmarkedPostIds`.
  Pasa `viewerId`/`isFollowing` a cada `AuthorResultCard`.

`getAuthorsDirectory`/`searchAuthors` ya seleccionaban `id` (verificado en sus
queries), así que no hubo cambios en esas queries. Anon → `getFollowingAuthorIds`
devuelve `[]` sin tocar la DB (guarda f48), el Set queda vacío y las cards
muestran "Follow".

Los componentes `author-directory-card.tsx` / `author-result-card.tsx` recibieron
el tipo `author.id`, y props nuevas `viewerId: string | null` e
`isFollowing: boolean`.

### `isFollowing` — bio del artículo
Un solo autor → `isFollowing(viewerId, authorId)` (más directo que el helper en
lote).

- **`src/lib/queries/get-post-by-slug.ts`**: el embed del autor pasó de
  `author:profiles!...(username, name, bio, avatar_url)` a
  `author:profiles!...(id, username, name, bio, avatar_url)` (única línea de la
  query tocada). `PostDetail` deriva del retorno → expone `author.id` sin más.
- **`src/components/ui/post-article.tsx`**: `ArticlePost.author` ganó `id:
  string`; `PostArticle` recibe `viewerId`/`viewerFollowing`. La bio monta
  `<FollowButton initialFollowing={viewerFollowing}>` salvo en el propio
  artículo.
- **`src/app/(main)/post/[slug]/page.tsx`**: resuelve `viewerId` antes del batch
  y añade `isFollowing(supabase, viewerId, post.author.id)` al `Promise.all` ya
  existente (junto a engagement y bookmarks). Pasa `viewerId`/`viewerFollowing`
  a `PostArticle`.

---

## 3. Propio viewer y z-10 / stretched-link

- **Propio viewer (botón oculto):** misma lógica que `author-profile-header.tsx`
  (`viewerId !== null && viewerId === author.id`). En las cards el `FollowButton`
  no se renderiza si `isOwnCard`; en la bio si `isOwnPost`. En las cards también
  exijo `hasUsername` (sin username no se puede cablear: la action revalida por
  `authorUsername` y el nombre ya degrada a texto plano por la guarda f33).
- **z-10 / navegación:** el `FollowButton` se envuelve en un `<span>` que conserva
  las clases de posición/visibilidad del antiguo botón (`z-10 mt-1 max-md:hidden`
  en directory; `z-10 shrink-0 max-md:hidden` en search). Va por encima del
  stretched link y, al ser un `<button>` (no el link), su click no dispara la
  navegación. Verificado por E2E: tras pulsar Follow en `/authors`, la URL sigue
  siendo `/authors`.
- **Responsive intacto:** no se tocó ningún breakpoint. El Follow de directory/
  search sigue siendo solo-desktop (`max-md:hidden` movido al wrapper). La bio no
  tenía `max-md:hidden` y sigue sin tenerlo (el Follow se ve en mobile, como el
  diseño Dl9kl/k2AKJQ).
- **Anon:** reusa la barrera de la f48 (la action `followAuthorAction` hace
  `redirect('/signin')` si no hay sesión). Verificado por E2E.

---

## 4. Comentarios actualizados (ya hay backend desde la f48)

Reescritos los comentarios de cabecera de los 3 componentes que afirmaban "sin
backend de follows" / "disabled honesto" → ahora describen el `FollowButton`
real (f52, sobre el backend f48).

---

## 5. Tests

### RTL de componentes (colocados)
- `author-directory-card.test.tsx`: renderiza `FollowButton` "Follow {autor}"
  habilitado por encima del link (z-10 en wrapper, `max-md:hidden`); estado
  Following; **oculto para el propio viewer**; sin username → ni link ni botón.
- `author-result-card.test.tsx`: equivalentes para `/search`.
- `post-article.test.tsx`: la bio monta el `FollowButton` real (ya no disabled);
  estado Following; **oculto en el propio artículo**; mock de `@/lib/actions/follow`.
- `follow-button.test.tsx` (f48): sin cambios, sigue verde (50 tests entre los 4).

### Tests de página (Server Components)
- `src/app/(main)/authors/page.test.tsx`: mock del cliente con `auth.getUser`
  (viewer anónimo por defecto) + mock de `get-following`/acciones. Cada card
  cablea "Follow {autor}"; **estado en lote** (autor seguido → Following);
  **propio viewer** (mock del cliente con su id → sin su botón).
- `src/app/(main)/search/page.test.tsx`: ídem; el assert "Follow disabled" pasó a
  "Follow {autor}" habilitado; test de estado en lote (Following).

### Integración
- `get-post-by-slug.int.test.ts`: añadido assert de que el select expone
  `author.id` (string no vacío). El resto de int (post-visibility, scheduled,
  dashboard-archive) usan asserts parciales del autor → no afectados.

### E2E
- `e2e/follow.spec.ts`: **nuevo** test "seguir desde el directorio /authors"
  (logueado → Follow → Following → persiste tras reload → mismo estado en el
  perfil → cleanup unfollow). Sigue a **Iris Okafor** (`irisokafor`), autor del
  seed que ningún otro E2E muta. Solo-desktop (skip en mobile-390, el frame del
  directorio no dibuja Follow).
- `e2e/authors.spec.ts`: el assert del viejo `button[title="Following authors is
  not available yet"]` (disabled) → ahora verifica el `FollowButton` real
  (`Follow …`, habilitado en desktop; oculto en mobile).

---

## 6. Flaky preexistente de la f48 destapado y arreglado (mínimo scope)

Al cablear el directorio y resetear la DB para una corrida determinista, el test
**del perfil** de la f48 (`follow.spec.ts`, autor `mayalinde`) empezó a fallar de
forma intermitente en su assert de conteo **absoluto** de followers
(`before + 1`).

Causa raíz (no es mi feature): con `fullyParallel: true` y 2 projects
(`desktop-1440` + `mobile-390`), ese test corre **dos veces a la vez sobre la
misma DB siguiendo al mismo autor** (`mayalinde`) → ambos workers compiten por su
contador de followers y el conteo esperado no cuadra. Quedaba enmascarado porque
la DB acumulaba estado entre corridas; el `db:reset` limpio lo expuso. (El propio
comentario del test asumía "un solo follow temporal a mayalinde".)

Fix quirúrgico en `e2e/follow.spec.ts` (sin tocar la lógica de aserción ni el
backend): el test del perfil sigue a un autor **distinto por project**
(desktop=`mayalinde`/Maya Linde, mobile=`tomasrey`/Tomás Rey) y usa email único
por project. Ningún autor del seed queda seguido por dos workers a la vez → sin
carrera. Validado: `playwright test e2e/follow.spec.ts e2e/authors.spec.ts` → 7
passed (1 skipped) en ambos projects, tras `db:reset`.

---

## 7. Resultado de `./init.sh --full`

Tras `pnpm db:reset` (estado determinista), `./init.sh --full`:

```
── 7. Typecheck ─ [OK] Typecheck limpio
── 8. Tests unitarios ─ [OK]  Test Files 131 passed (131) · Tests 788 passed (788)
── 9. [full] Supabase local ─ [OK] arriba
── 10. [full] Tests de integración ─ [OK] verdes
── 11. [full] Build de producción ─ [OK]
── 12. [full] E2E (playwright) ─ 122 passed, 33 skipped, 1 failed
      → [mobile-390] mobile-extended.spec.ts:76 (rutas protegidas, overflow en /dashboard)
```

El único fallo E2E es **`mobile-extended:76`**, uno de los flaky **AJENOS
conocidos** que la consigna indica ignorar. Confirmado flaky (no regresión mía):
`playwright test e2e/mobile-extended.spec.ts:76` aislado → **1 passed**. La ruta
que desborda es `/dashboard`, que esta feature no toca (en mobile los Follow del
directorio/búsqueda están ocultos; el dashboard no tiene Follow).

- Cero hex fuera de globals.css (check de `init.sh` verde; grep manual en los
  archivos tocados → 0).
- Sin cambios de esquema (`supabase/migrations/` intacto). Ningún componente
  importa `@supabase/supabase-js` directo.
- Lint (neostandard) limpio.

---

## 8. Fidelidad visual

La feature **reusa el `FollowButton` del perfil** (frame n48PY), ya verificado
visualmente en la f48 contra Pencil — no introduce diseño nuevo. La verificación
aquí es que ese botón aparece bien posicionado en cada sitio sin romper el
layout. Capturas reales del dev server a 1440px (viewer anónimo → estado Follow,
primary terracota + crayon + radius-full, idéntico al del perfil):

- `progress/design-refs/impl-f52-authors-card.png` — card del directorio.
- `progress/design-refs/impl-f52-search-author.png` — author result de /search.
- `progress/design-refs/impl-f52-article-bio.png` — bio card del artículo.

Las tres muestran el Follow primary en su posición, con el layout de la card/bio
intacto. El estado Following (secondary/surface-card) es el mismo componente y lo
cubren los tests RTL/E2E.

(Nota: las MCP tools de Pencil/Claude-Preview no estaban disponibles en la sesión
del implementer; las capturas se generaron con el Playwright del repo contra el
dev server, evidencia ejecutable y reproducible.)

---

## 9. Archivos modificados

Código:
- `src/lib/queries/get-post-by-slug.ts` (select del autor + id)
- `src/components/ui/post-article.tsx`
- `src/components/ui/author-directory-card.tsx`
- `src/components/ui/author-result-card.tsx`
- `src/app/(main)/post/[slug]/page.tsx`
- `src/app/(main)/authors/page.tsx`
- `src/app/(main)/search/page.tsx`

Tests:
- `src/components/ui/post-article.test.tsx`
- `src/components/ui/author-directory-card.test.tsx`
- `src/components/ui/author-result-card.test.tsx`
- `src/app/(main)/authors/page.test.tsx`
- `src/app/(main)/search/page.test.tsx`
- `src/lib/queries/get-post-by-slug.int.test.ts`
- `e2e/follow.spec.ts` (nuevo test directorio + fix race del test del perfil)
- `e2e/authors.spec.ts` (assert del Follow real)

Otros:
- `feature_list.json` (f52 → `in_progress`)
- `progress/current.md`, `progress/design-refs/impl-f52-*.png`
