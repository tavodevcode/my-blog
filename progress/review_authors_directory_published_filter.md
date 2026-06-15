# Review — feature 33 authors_directory_published_filter

**Veredicto:** APROBADO

## Resumen
El filtro de >=1 post publicado y la guarda defensiva contra username
nulo/vacío están implementados exactamente como describe el informe del
implementer. Verificado por lectura del código + ejecución de gates.

## Acceptance (feature 33)

- [x] Un profile sin posts publicados NO aparece en /authors ni en la búsqueda
  de autores.
  - `get-authors-directory.ts:60` → `.filter((author) => author.stories > 0)`
    aplicado tras el `.map(...)` y **antes** del `.sort(...)`. Correcto.
  - `search-authors.ts:30` → mismo `.filter((author) => author.stories > 0)`
    sobre el `data.map(...)` encadenado. Criterio idéntico (`stories` =
    embed count published).
  - Cubierto por int tests con cuenta fantasma real (createIntTestUser):
    `get-authors-directory.int.test.ts:39-65` (ghost NO en el directorio) y
    `search-authors.int.test.ts:69-99` (ghost NO en la búsqueda aunque su
    username matchee el ilike). Ambos hacen cleanup con deleteIntTestUser en
    afterAll → aislado/limpio.

- [x] Los autores del seed siguen listados con sus conteos correctos; ningún
  autor listado lleva a 404.
  - Filtro no toca semántica del join ni los conteos; sort intacto
    (stories desc, desempate alfabético).
  - `get-authors-directory.int.test.ts:21-37, 57-64, 84-94` cruzan conteos
    contra `getAuthorStats` (stories y claps) para mayalinde y verifican que
    los 6 usernames del seed siguen presentes. Verde.

- [x] Guarda contra username nulo/vacío (no se construye /author/ ni
  /author/undefined).
  - `author-directory-card.tsx:43` y `author-result-card.tsx:35`:
    `hasUsername = typeof author.username === 'string' && author.username.length > 0`.
    Sin username el nombre se degrada a texto plano (no `TransitionLink`).
  - Unit tests nuevos: `author-directory-card.test.tsx` y
    `author-result-card.test.tsx` afirman `queryByRole('link')` === null con
    `username: ''`. Verdes.
  - No hay otros puntos de construcción de `/author/` afectados (sitemap,
    post-article, page.tsx operan sobre datos ya válidos).

- [x] Test de integración del directorio actualizado; ./init.sh verde con el
  stack local.
  - Ver comandos abajo.

## Reglas duras
- Cero deps nuevas: `git diff HEAD -- package.json pnpm-lock.yaml` vacío.
- Cero hex fuera de globals.css: gate de init.sh verde.
- 4 capas: filtro en `lib/queries/`, cards puras en `components/ui/` (sin
  fetching ni Supabase). Respeta `docs/architecture.md`.
- neostandard/TS estricto: lint y typecheck verdes; sin `any`.
- Sin regresión: 628 unit (626 + 2 cards) verdes.

## Comandos ejecutados
- `./init.sh` → VERDE: lint, typecheck, cero hex, **628 unit tests**,
  119 test files, 1 feature in_progress.
- `pnpm dlx supabase status` → API/DB local arriba (54321/54322).
- `pnpm test:int <get-authors-directory|search-authors>.int.test.ts` →
  **17/17 verdes** (2 archivos).
- `pnpm test:int` (suite completa) → **119/119 verdes** (29 archivos).

## Nota
El working tree contiene también cambios de otra feature (404 /
not-found, ya con su propio review_fix_404_duplicate_chrome.md). No forman
parte de f33 y no afectan este veredicto.

## Cambios requeridos
Ninguno.
