# Review — feature 53 `article_share_more_actions`

**Veredicto:** APPROVED
**Fecha:** 2026-06-17 · **Agente:** reviewer
**Gate principal:** `./init.sh --full` → **VERDE (exit 0)**.

## Gate: `./init.sh --full` (verde)

Corrida completa con Supabase local arriba. Todos los bloques `[OK]`:

- Entorno (node v24.13.1, pnpm 11.1.1), arnés y archivos base.
- Política PM: solo `pnpm-lock.yaml`, sin `package-lock.json`/`yarn.lock`.
- `feature_list.json` válido (53 features, 1 in_progress).
- Tokens: **cero hex fuera de globals.css**.
- Lint (neostandard) limpio · Typecheck (`tsc --noEmit`) limpio.
- Unit (vitest): **133 files, 802 passed**.
- Integración (Supabase local) verde · Build de producción OK · E2E (playwright) verdes.

Re-ejecuté en aislado las 3 suites tocadas → `3 passed (33 tests)`.

## Checklist de acceptance (cada criterio: PASS + evidencia)

### A1 — Share: Web Share nativa + fallback a clipboard con confirmación accesible, en byline desktop y M Article Bar mobile — **PASS**
- `src/components/ui/share-button.tsx:1` es client island (`'use client'`).
- `share-button.tsx:43` usa `navigator.share` cuando `typeof navigator.share === 'function'`; `:49` ignora `AbortError` (return silencioso, no cae al fallback); cualquier otro fallo cae a `:55` `navigator.clipboard.writeText(url)` + `showCopied()`.
- Confirmación accesible: `share-button.tsx:76-82` `<span role='status' aria-live='polite'>` con `Link copied`, auto-oculta a `CONFIRMATION_MS=2000` (`:24,:37`), cleanup del timeout en `:30`.
- Montado en AMBOS sitios: `post-article.tsx:91` (M Article Bar mobile, `gap-4`) y `post-article.tsx:152` (byline desktop, `gap-[18px] max-md:hidden`).

### A2 — Menú «...»: a11y tipo UserMenu (role menu/menuitem, aria-haspopup/expanded, Escape + click-fuera, foco) con Copy link / Share on X / Share via email — **PASS**
- `src/components/ui/article-more-menu.tsx:1` client island. Trigger `:89-98` con `aria-haspopup='menu'` + `aria-expanded={open}`; popover `:100-103` `role='menu'`; items `role='menuitem'` (`:107,:114,:124`).
- Cierre por `pointerdown` fuera (`:52-57`) y `Escape` (`:58-60`) — patrón idéntico a `user-menu.tsx:29-45`.
- **Copy link** `:105-112`: `handleCopyLink` (`:70-80`) cierra el menú, copia `url` y muestra confirmación.
- **Share on X** `:113-122`: `<a target='_blank' rel='noopener noreferrer'>`, href `:82` `https://twitter.com/intent/tweet?text=${encodeURIComponent(title)}&url=${encodeURIComponent(url)}`.
- **Share via email** `:123-130`: href `:83` `mailto:?subject=${encodeURIComponent(title)}&body=${encodeURIComponent(url)}`.

### A3 — URL canónica absoluta en cliente (`window.location.origin + '/post/' + slug`), texto = título; sin backend, sin esquema, sin deps nuevas — **PASS**
- `ShareButton`: `share-button.tsx:41` `const url = `${window.location.origin}/post/${slug}`` en el handler (window existe al click).
- `ArticleMoreMenu`: SSR-safe (los `<a>` necesitan href válido ya en el DOM) — arranca con path relativo `:36` y se promueve a absoluto en `useEffect` `:40-43` (mismo patrón que `theme-toggle.tsx`; `eslint-disable react-hooks/set-state-in-effect` justificado en `:41`).
- Texto = `post.title` (props desde el server component; `post-article.tsx:91,92,152,153`). El server solo pasa `slug`+`title`, no construye URL.
- Sin backend / sin migraciones. **`package.json` y `pnpm-lock.yaml` SIN cambios** (`git diff --name-only HEAD` vacío para ambos).

### A4 — Fidelidad visual de los iconos (b7LwnQ desktop, k2AKJQ mobile, light+dark); menú consistente con UserMenu/tokens — **PASS (con nota MCP)**
- Invariancia estructural verificada por `git diff` de `post-article.tsx`: los 4 `<button disabled>` se reemplazan 1:1 por `<ShareButton>`/`<ArticleMoreMenu>`; el icono lucide (`Share`/`Ellipsis`), `h-5 w-5`, `text-text-secondary`, el orden (clap→bookmark→share→more / bookmark→share→more) y los gaps (`gap-[18px]` desktop, `gap-4` mobile) y la visibilidad responsive (`max-md:hidden` byline / `md:hidden` barra) quedan intactos. Imports lucide huérfanos (`Share`/`Ellipsis`) eliminados; comentarios/labels A-002 ("not available yet", "decorativos/sin feature") eliminados.
- Popover del menú con clases idénticas al UserMenu (`absolute right-0 top-[calc(100%+8px)] z-10 min-w-44 rounded-xl border border-border-subtle bg-surface-card p-1.5 shadow-crayon`), solo tokens (cero hex → dark mode correcto). Confirmación con tokens (surface-card, border-subtle, shadow-crayon, text-text-primary).
- Registro de fidelidad presente en `progress/impl_article_share_more_actions.md` (screenshots Playwright light+dark + invariancia).
- **NOTA (no bloqueante):** las herramientas MCP `pencil` NO están disponibles para subagentes (implementer ni reviewer). La verificación pixel-perfect contra b7LwnQ/k2AKJQ en el `.pen` la hace el LEADER. Dado que los iconos son byte-idénticos a los `<button disabled>` previos (ya fieles), no se esperan desviaciones. Conforme al contrato, NO bloqueo solo por ausencia de MCP.

### A5 — Tests RTL de ambos componentes + E2E determinista; cero hex; init --full verde — **PASS**
- `share-button.test.tsx` (7 tests, ejercitan lógica real): nombre accesible + icono 20px; con Web Share invoca `navigator.share({title,url})` con URL canónica y NO copia; `AbortError` no cae al fallback; otro error sí; sin Web Share copia al portapapeles (clipboard mockeado con `Object.defineProperty` configurable, definido tras `userEvent.setup()` — nota técnica correcta) y muestra `role=status`; auto-oculta a ~2s (`waitFor` real).
- `article-more-menu.test.tsx` (7 tests): reposo cerrado con aria-haspopup/expanded; abre y rinde 3 menuitem en orden; href de X (intent + encode + target/rel); href de mailto; Copy link copia + confirma + cierra; Escape cierra; click-fuera cierra.
- `post-article.test.tsx` actualizado: asserts de share/«...» como islands reales habilitados (2× cada uno), M Article Bar conserva 4 triggers (`:261`), byline `max-md:hidden` (`:267`), comentario A-002 reescrito.
- E2E `e2e/article-actions.spec.ts` (2 tests × 2 projects = 4): determinista (NO depende de `navigator.share`, ausente en Chromium headless) — abre «...» → Copy link → confirmación visible `role=status` + menú cerrado (`grantPermissions` clipboard, assert = confirmación visible no contenido del portapapeles); 2.º test: href de Share on X con título/URL canónica codificados, target/rel. Corre en `desktop-1440` y `mobile-390`.
- Cero hex fuera de globals.css (check del repo + grep). `./init.sh --full` verde.

## Checkpoints (CHECKPOINTS.md)
- C3 (arquitectura): [x] — `ui/` puros (props slug/title, cero fetching, sin supabase-js); cero hex fuera de globals.css; sin `console.log`; único lockfile `pnpm-lock.yaml`; `ejemplo-harness-...` intacto.
- C4 (verificación real): [x] — tests colocados para cada componente nuevo; `pnpm lint`/`typecheck` limpios; feature con flujo → E2E presente + `./init.sh --full` pasado por el reviewer; `pnpm test:unit` > 0 y verde (802). Fidelidad visual MCP la cierra el leader (límite conocido).
- C2 (estado coherente): [x] — 1 sola feature `in_progress` (la 53); `progress/current.md` describe la sesión activa.

## Conventions / architecture (docs)
- TS estricto, neostandard (lint limpio), sin `any`. Server Components por defecto; `'use client'` solo en las dos hojas interactivas. Islas cliente bien acotadas (no suben estado a la page). a11y sin regresiones (axe en el flujo del artículo sigue verde dentro del E2E suite). Sin errores crudos al usuario (catch silenciosos honestos cuando no hay clipboard/share, el trigger conserva su nombre accesible).
- Observación menor (no bloqueante): el import de `ShareButton` en `post-article.tsx:8` queda tras `FollowButton` y antes de `MarkdownContent` (no estrictamente alfabético), pero la regla de orden de imports de ESLint lo acepta — `pnpm lint` pasa. No es desviación.

## Cambios requeridos
Ninguno.

VERDICT: APPROVED
