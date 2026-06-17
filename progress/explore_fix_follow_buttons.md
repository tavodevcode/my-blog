# Explore — Fix de los botones de Follow (diagnóstico)

Bug reportado: "no todos los botones de Follow funcionan". La **f48** cableó el
Follow real solo en el header del perfil de autor. El resto de los Follow de la
UI son botones decorativos `disabled` heredados de fases previas (cuando aún no
existía el backend de follows). Quedaron sin actualizar al cerrar la f48.

---

## 1. Inventario de TODOS los Follow de la UI

| # | Ubicación (archivo:línea) | Tipo de botón | ¿Cableado a la action? | Notas |
|---|---|---|---|---|
| 1 | `src/components/ui/author-profile-header.tsx:123-128` | **`FollowButton` real (f48)** | **Sí** — `followAuthorAction`/`unfollowAuthorAction` vía el client island | Único Follow funcional. Recibe `authorId`, `authorUsername`, `authorName`, `initialFollowing`. Oculto en perfil propio (`isOwnProfile`, línea 60/121). |
| 2 | `src/components/ui/author-directory-card.tsx:89-96` | `<Button variant='secondary' disabled>` inerte | **No** | Card del directorio `/authors` (frame J27HlC). `title='Following authors is not available yet'`. Solo-desktop (`max-md:hidden`). Comentario del componente (líneas 11-14) aún dice "sin backend de follows". |
| 3 | `src/components/ui/author-result-card.tsx:71-78` | `<Button variant='secondary' disabled>` inerte | **No** | Card de resultados de autor en `/search` (frame LA8cn). Mismo `title`, mismo `max-md:hidden`. |
| 4 | `src/components/ui/post-article.tsx:245-247` | `<Button variant='secondary' disabled>` inerte | **No** | Author Bio Card al pie del artículo `/post/[slug]` (frame Dl9kl). Mismo `title`. Es el que un lector ve más a menudo → probablemente el origen principal de la queja. |

Búsquedas hechas: `grep -rniE "follow"` en `src/`, y consumidores de
`AuthorDirectoryCard`/`AuthorResultCard`/`AuthorProfileHeader`.

**Lo que NO es un botón de Follow** (descartados):
- Home `/` pestaña **"Following"** (`src/app/(main)/(home)/page.tsx:176-250`):
  es un **feed** de posts de autores seguidos (f49), no un botón Follow. Su
  empty-state invita a "Follow a few writers" pero no renderiza ningún botón.
- `src/components/layout/footer.tsx`, `topic-header.tsx`, `feed-tabs.tsx`,
  `empty-state.tsx`: los hits de "follow" son copy/labels, no affordances.
- No existe ninguna sección "Suggested authors" / "Who to follow" / sidebar.

➡️ **3 botones inertes** (#2 directorio, #3 búsqueda, #4 bio del post) frente a
1 real (#1 perfil). Eso coincide exactamente con "no todos funcionan".

---

## 2. ¿El `FollowButton` del perfil (f48) tiene algún bug?

Revisado `follow-button.tsx`, `follow.ts`, `follow-core.ts`, `get-following.ts`,
`author-profile-header.tsx`, `profile-content.tsx`. **El del perfil está bien
implementado**, sin bug evidente:

- **No logueado** → ✅ correcto. La action server (`followAuthorAction`/
  `unfollowAuthorAction`, `follow.ts:27-28,49-51`) hace `redirect('/signin')`
  cuando `user === null`. (No se previene en cliente, pero el patrón clap/
  bookmark de la f11 es el mismo: la barrera está en la action.)
- **Perfil propio** → ✅ doble barrera. El botón ni se renderiza
  (`author-profile-header.tsx:60` `isOwnProfile` + guard línea 121), y la action
  rechaza `user.id === authorId` (`follow.ts:32-34`). Además `isFollowing`
  devuelve `false` para auto-relación (`get-following.ts:16`) y el CHECK
  `follows_no_self` en DB es la barrera dura.
- **Reflejo Follow/Following** → ✅ `useState(initialFollowing)` +
  `useTransition`; en éxito hace `setFollowing(result.following)`
  (`follow-button.tsx:33,46`). `variant` y `aria-pressed`/`aria-label` derivan de
  `following` (líneas 58,61-64). Idempotente en `follow-core.ts` (ignora 23505 /
  delete sin filas).
- **Estado inicial server-side** → ✅ `profile-content.tsx:20-28` resuelve
  `viewerId` y `viewerFollowing` (`isFollowing`) en `Promise.all` y los pasa al
  header → al `FollowButton`. `revalidatePath('/author/[username]')` refresca el
  conteo de followers SSR tras togglear.

**Conclusión**: el problema NO es un bug en el `FollowButton`; es que los otros 3
sitios nunca lo usaron (siguen con el `<Button disabled>` decorativo).

---

## 3. Datos que necesitarían los botones inertes para cablearse

El `FollowButton` exige 4 props: `authorId`, `authorUsername`, `authorName`,
`initialFollowing`. Estado por autor:

### #2 Directorio `/authors` (`author-directory-card.tsx`)
- Query `getAuthorsDirectory` (`get-authors-directory.ts:25-73`) **YA trae `id`,
  `username`, `name`** (línea 35 select incluye `id`). Falta solo `initialFollowing`.
- `DirectoryAuthor` (interface líneas 13-23) ya expone `id`/`username`/`name`.
- **Para el estado en lote**: usar `getFollowingAuthorIds(supabase, viewerId)`
  (`get-following.ts:47-60`) UNA vez en la page → `Set` → `isFollowing = set.has(author.id)`.
  Evita N+1. La page `/authors` (`src/app/(main)/authors/page.tsx:67`) debe
  resolver `viewerId` (hoy NO lo hace) y pasar el flag por card.

### #3 Búsqueda `/search` (`author-result-card.tsx`)
- `searchAuthors` (`search-authors.ts:11-36`) **YA trae `id`, `username`, `name`**
  (select línea 17 incluye `id`; `SearchAuthor` lo expone). Falta `initialFollowing`.
- Mismo patrón en lote con `getFollowingAuthorIds` desde la page `/search`
  (`src/app/(main)/search/page.tsx:114`), que debe resolver `viewerId`.

### #4 Bio Card del post `/post/[slug]` (`post-article.tsx`)
- ⚠️ **Aquí falta dato**: `ArticlePost.author` (interface líneas 37-43) **NO
  tiene `id`**, y la query `get-post-by-slug.ts:7` selecciona el autor como
  `author:profiles!...(username, name, bio, avatar_url)` — **sin `id`**.
- Para cablear: (a) añadir `id` al select de `get-post-by-slug.ts` y al tipo
  `author` de `ArticlePost`; (b) la page del post debe resolver `viewerId` +
  `isFollowing(viewerId, author.id)` (un solo autor → basta `isFollowing`, no
  hace falta el helper en lote) y pasar `initialFollowing` a `PostArticle`.

`getFollowingAuthorIds` (f48) **sí ayuda** y es la pieza correcta para el modo
"lista de autores" (#2, #3). Para #4 (un autor) `isFollowing` es más directo.

---

## 4. Alcance propuesto del fix (sin implementar)

Reutilizar el `FollowButton` y las acciones de la f48; **no se toca el backend
ni el schema** (la tabla `follows`, RLS, acciones y queries ya existen).

1. **`/post/[slug]` (bio card)** — el de mayor impacto:
   - `get-post-by-slug.ts`: añadir `id` al embed del autor.
   - `post-article.tsx`: añadir `id` a `ArticlePost.author`; reemplazar el
     `<Button disabled>` (línea 245-247) por `<FollowButton>` cuando el viewer
     no sea el propio autor; recibir `viewerId`/`initialFollowing` por props.
   - La page del post: resolver `viewerId` + `isFollowing`. (Ojo: `PostArticle`
     parece server component — verificar dónde inyectar el island.)

2. **`/authors` (directory card)**:
   - `authors/page.tsx`: resolver `viewerId` y `getFollowingAuthorIds` →
     pasar `viewerId` + `initialFollowing` por card.
   - `author-directory-card.tsx`: prop nueva (p. ej. `viewerId`,
     `initialFollowing`); sustituir el `<Button disabled>` por `<FollowButton>`
     (ocultar en autor == viewer). Mantener el `z-10` para no robar el stretched
     link de navegación; decidir si se mantiene `max-md:hidden` o se muestra en
     mobile.

3. **`/search` (author result card)**:
   - Igual que #2 pero desde `search/page.tsx` + `author-result-card.tsx`.

4. **Limpieza de coherencia**: actualizar los comentarios que afirman "no hay
   backend de follows" / "disabled honesto" en los 3 componentes (ya hay
   backend desde la f48). Refrescar/añadir tests (`*.test.tsx`) de esos 3
   componentes (hoy asumen botón `disabled`).

**Decisiones de UX a confirmar antes de implementar** (no bloqueantes para el
diagnóstico): ¿mostrar Follow en mobile en directory/search (hoy `max-md:hidden`)?;
¿ocultar el botón cuando el viewer es el propio autor en cada card, como hace el
perfil? Recomiendo replicar el comportamiento del perfil (ocultar en autor propio).

**Riesgo/efecto colateral**: en las cards, el `FollowButton` es un client island
dentro de una `<article>` con stretched link; hay que conservar `z-10` y
`onClick` con `stopPropagation` implícito (el botón ya no es el link) para que el
click en Follow no dispare la navegación de la card.
