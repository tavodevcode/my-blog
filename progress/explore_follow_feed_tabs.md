# Exploración — Follow/Message (Author Profile) y tabs del Home Feed

Alcance: mapear botones/pestañas SIN funcionalidad en (A) `/author/[username]`
(frame `n48PY`, feature 12) y (B) Home Feed `/` (frame `ogQAa`, feature 6),
y confirmar qué backend existe o falta detrás de cada uno.

Repo: Next.js App Router + TS + Supabase local, sin ORM. Las queries usan el
cliente JS de supabase-js (`.from(...).select(...)`), no SQL crudo.

---

## A. Author Profile (`/author/[username]`, feature 12)

### A.1 — Botones Follow / Message: dónde viven y si están cableados

**Página y árbol de componentes:**
- `src/app/(main)/author/[username]/page.tsx` — resuelve el autor (404 real si
  no existe) y streamea el contenido dentro de `<Suspense>`.
- `src/app/(main)/author/[username]/profile-content.tsx:36-51` — compone
  `<AuthorProfileHeader>`, `<AuthorProfileTabs>`, `<AuthorStoriesGrid>` y
  `<AuthorAboutCard>`.

**Follow / Message están en el header del perfil:**
- `src/components/ui/author-profile-header.tsx:104-111`

```tsx
<div className='flex items-center gap-3.5 pt-1.5 ...'>
  <Button disabled title='Following authors is not available yet'>
    Follow
  </Button>
  <Button variant='secondary' disabled title='Messaging authors is not available yet'>
    Message
  </Button>
</div>
```

- Son **`<button>` reales** (el componente `Button`, `src/components/ui/button.tsx`,
  renderiza `<button>` cuando no recibe `href`), pero con `disabled` puesto y un
  `title` honesto. **NO tienen `onClick`, ni `href`, ni handler de ningún tipo**
  (verificado: cero `onClick|onFollow|href` en el archivo). Son inertes por diseño.
- El comentario del propio componente (líneas 102-103) lo deja explícito:
  *"Follow/Message visuales: deshabilitados honestos (sin backend de follows/mensajes)"*.
- NO hay un segundo botón Follow en otra card: la `AuthorAboutCard`
  (`src/components/ui/author-about-card.tsx`) NO tiene Follow (el diseño traía
  map-pin/website/follow que se omitieron por no existir en el esquema). El
  comentario del header menciona "el Follow de la bio card (f7)" pero esa bio
  card no aparece en el perfil actual.

### A.2 — ¿Existe un sistema de follows?

**NO existe. Habría que crearlo desde cero.** Evidencia:
- Migraciones (`supabase/migrations/`): solo existen las tablas `profiles`,
  `topics`, `posts`, `post_topics`, `claps`, `bookmarks` (todas en
  `20260611080000_initial_schema.sql`). Migraciones posteriores solo añaden el
  enum `post_visibility`, `published_at` programado, cover image y una RPC de
  conteo de bookmarks. **Ninguna tabla `follows`/`followers`/`following`.**
- `src/lib/supabase/database.types.ts` — las únicas keys de tablas son:
  `bookmarks`, `claps`, `post_topics`, `posts`, `profiles`, `topics`. Sin follows.
- `src/lib/queries/` y `src/lib/actions/` — no hay ninguna query ni acción
  follow/unfollow. Los `'use server'` existentes son: `auth.ts`, `engagement.ts`
  (claps + bookmarks), `posts.ts`, `settings.ts`. Nada de follows.
- `src/lib/queries/get-author-stats.ts:5-8` documenta que el diseño pedía
  "stories · followers · following" pero **se sustituyó por "N stories · N claps"**
  porque no hay tabla follows.

**Qué haría falta para implementarlo (de cero):**
tabla nueva `follows (follower_id, following_id, created_at)` con PK compuesta +
índices → grants → policies RLS (select público o propio, insert/delete del
follower) → server action follow/unfollow (revalidate) → estado en UI (el botón
deja de ser `disabled`, pasa a Client Component con estado following/optimistic)
→ opcional: contadores followers/following en `getAuthorStats` y feed "Following".

### A.3 — Message: ¿hay mensajería/DM?

**NO existe ningún sistema de mensajería/DM.** Confirmado: no hay tabla
`messages`/`conversations`/`dm`, ni ruta, ni acción. (Los únicos matches de
"message" en `supabase/` son comentarios de `config.toml` sobre SMS/MFA de auth,
no contenido de la app.)
- Opciones realistas: **no hay backend de mensajería**. Implementarlo sería un
  módulo completo nuevo (tabla(s) de conversaciones+mensajes, RLS por
  participante, realtime, UI de bandeja). Alternativa barata y honesta: dejar el
  botón deshabilitado, o reemplazarlo por un `mailto:`/enlace externo. No hay
  nada reutilizable hoy.

---

## B. Home Feed — tabs Popular / Following / Audio (feature 6)

### B.4 — Dónde se renderizan los tabs y si están cableados

- `src/app/(main)/(home)/page.tsx` es la Home (grupo de rutas `(home)` → `/`).
- Los tabs viven en el componente local `FeedTabs`, **`src/app/(main)/(home)/page.tsx:98-119`**:

```tsx
const INACTIVE_TABS = ['Popular', 'Following', 'Audio'] as const
function FeedTabs () { ... }
```

- **No son botones**: "Latest" es el único tab "activo" (con underline accent) y
  el resto (`Popular`, `Following`, `Audio`) se renderizan como **`<span>` de
  texto plano muted**, sin `<button>`, sin `onClick`, sin estado, sin handler.
  El comentario (líneas 93-97) lo dice: *"Tabs KE8wq: presentacionales… 'Latest'
  es el único tab real… sin botones que no hacen nada"*. `Audio` además se oculta
  en mobile (`max-md:hidden`).
- Mismo patrón en el perfil: `AuthorProfileTabs`
  (`src/components/ui/author-profile-tabs.tsx`) tiene "Stories" activo y
  "About"/"Saved" como texto plano inerte.

### B.5 — Queries que alimentan el feed hoy + ¿hay conteo de claps para "Popular"?

- El feed renderiza dos queries (page.tsx:187-190):
  - `getFeaturedPosts` — `src/lib/queries/get-featured-posts.ts`
  - `getFeedPosts` — `src/lib/queries/get-feed-posts.ts`
- **`getFeedPosts`** (`get-feed-posts.ts:17-32`): trae posts `published` +
  `visibility=public` + `published_at <= now()`, **ordenados por
  `published_at desc`** (más reciente primero). Es exactamente el tab "Latest".
  NO trae conteo de claps.
- **El conteo de claps SÍ está disponible** y ya se usa para "Featured":
  `getFeaturedPosts` (`get-featured-posts.ts:16-37`) selecciona
  `${POST_SUMMARY_SELECT}, claps (count)`, suma los counts en memoria
  (`clapTotal`) y ordena por `clapTotal desc` (empate → más reciente).
  → Un tab **"Popular" es perfectamente implementable** reutilizando este patrón
  de `claps (count)` para ordenar el feed por aplausos en vez de por fecha.
- Esquema de claps (`20260611080000_initial_schema.sql:67-74`): tabla `claps`
  con columna `count` (1..50), una fila por `(post_id, user_id)`. El "total" de
  un post = suma de `count`. RLS de claps es lectura pública, así que anon puede
  ordenar por popularidad.

### B.6 — Audio: ¿existe modelo de contenido de audio/podcast?

**NO existe.** Confirmado: no hay columna, tabla ni campo de audio/podcast en
ningún sitio. La tabla `posts` tiene `title, slug, excerpt, content, cover_image,
status, visibility, published_at` — **ningún campo de audio**. Búsqueda de
`audio|podcast` en `supabase/` y `database.types.ts`: sin resultados (los únicos
hits en `src/app/(main)/(home)/page.tsx` son el literal del tab `'Audio'` y su
comentario). **El tab "Audio" no tiene absolutamente nada de datos detrás** —
sería contenido nuevo (campo/tabla + UI de player + ingestión).

### B.7 — Following (feed): dependencia

El tab "Following" del feed **depende del sistema de follows de A.2, que no
existe**. Sin tabla `follows` no hay a quién seguir ni cómo filtrar el feed por
autores seguidos. Es decir: Following (feed) y Follow (perfil) son la misma
feature de fondo — primero la tabla follows + action, luego el feed filtrado por
`author_id IN (autores que sigo)`.

---

## Resumen de capacidades (qué existe / qué falta)

| Capacidad | ¿Existe backend? | Notas |
|---|---|---|
| Tabla `follows` | ❌ NO | Crear de cero: tabla + RLS + action + estado UI |
| Mensajería / DM | ❌ NO | Módulo completo nuevo; nada reutilizable |
| Modelo de audio/podcast | ❌ NO | Ni columna ni tabla; tab "Audio" sin datos |
| Conteo de claps para "Popular" | ✅ SÍ | `claps (count)` ya usado en `getFeaturedPosts` |
| Orden por fecha (Latest) | ✅ SÍ | `getFeedPosts` ordena `published_at desc` |
| Botones Follow/Message | inertes | `<button disabled>` con `title`, sin handler (author-profile-header.tsx:104-111) |
| Tabs Popular/Following/Audio | inertes | `<span>` texto plano, no botones (page.tsx:98-119) |
