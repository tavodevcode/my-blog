# Impl f33 — authors_directory_published_filter

## Causa

`/authors` (`getAuthorsDirectory`) hace un LEFT join sobre `profiles` con
`posts(count)`, así que lista TODOS los profiles, incluidas las cuentas que deja
el E2E de signup: 0 posts publicados y a veces sin username válido. Al abrir su
card, `getAuthorByUsername` no las resuelve → `notFound()`. Lo mismo en
`searchAuthors` (mismo patrón de embed count, sin filtro por conteo).

## Cambios

### Queries (lib/queries)

- `src/lib/queries/get-authors-directory.ts`: tras el `.map(...)` y **antes**
  del `.sort(...)`, añadido `.filter((author) => author.stories > 0)`. Robusto,
  sin tocar la semántica del join ni los conteos. Los autores del seed (todos
  con posts) no cambian de orden ni de conteo.
- `src/lib/queries/search-authors.ts`: el `data.map(...)` pasa a expresión
  encadenada con el mismo `.filter((author) => author.stories > 0)`. `stories`
  ya estaba en el shape (embed count published), así que el criterio es idéntico.

### Cards (components/ui) — guarda defensiva contra username nulo/vacío

- `src/components/ui/author-directory-card.tsx`: `hasUsername = typeof
  author.username === 'string' && author.username.length > 0`. Si falta, el
  nombre se renderiza como texto plano en vez de `TransitionLink`; nunca se
  construye `/author/` ni `/author/undefined`.
- `src/components/ui/author-result-card.tsx`: misma guarda y mismo degradado.

Con el filtro de >=1 post las cuentas E2E ya no llegan a las cards; la guarda
evita futuros enlaces rotos. No hay otros puntos de construcción de `/author/`
afectados (`post-article`, `sitemap`, `page.tsx` operan sobre datos ya válidos).

## Tests

### Integración (contra Supabase local real)

- `src/lib/queries/get-authors-directory.int.test.ts`:
  - Renombrado el caso "lista todos los profiles" → "lista los autores del seed
    (todos con >=1 post published)".
  - Nuevo: "todos los autores listados tienen al menos un post published".
  - Nuevo `describe` con un profile fantasma creado vía `createIntTestUser`
    (trigger crea profile, no publica posts) + cleanup `deleteIntTestUser`:
    afirma que NO aparece en el directorio y que los seed siguen con conteos
    correctos (cruzado contra `getAuthorStats`).
- `src/lib/queries/search-authors.int.test.ts`:
  - Nuevo `describe` análogo: el ghost no aparece aunque su username matchee el
    ilike; los autores del seed con posts siguen apareciendo.

### Unit (cards)

- `author-directory-card.test.tsx` y `author-result-card.test.tsx`: caso nuevo
  "sin username no renderiza un link roto: nombre como texto".

## Resultado

- `./init.sh` **verde**: lint, typecheck, cero hex, **628 unit tests** (626 + 2
  de las cards), 1 feature in_progress.
- `pnpm test:int` (stack local arriba, `supabase status` running) **verde**:
  119/119 int tests. Los dos archivos afectados aislados: **17/17**.

## Restricciones respetadas

- Solo pnpm. Cero deps nuevas. Cero hex fuera de globals.css. TS estricto,
  neostandard limpio. 4 capas (queries en lib, cards en ui). Orden/conteos del
  seed intactos.

NO marcada `done` (pendiente veredicto del reviewer).
