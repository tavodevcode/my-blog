# Impl — Feature 53 `article_share_more_actions`

> Cablear los botones de compartir y «...» del lector de artículos
> (`/post/[slug]`). Sin backend, sin cambios de esquema, sin dependencias nuevas.
> Estado: **implementada y verde**, dejada `in_progress` para review.
> Fecha: 2026-06-17.

## Archivos creados

- `src/components/ui/share-button.tsx` — client island del botón compartir.
- `src/components/ui/share-button.test.tsx` — tests RTL (7).
- `src/components/ui/article-more-menu.tsx` — client island del menú «...».
- `src/components/ui/article-more-menu.test.tsx` — tests RTL (7).
- `e2e/article-actions.spec.ts` — E2E determinista (2 tests × 2 projects = 4).

## Archivos editados

- `src/components/ui/post-article.tsx` — cableado: importa los dos islands,
  reemplaza los 4 `<button disabled>` (Share+Ellipsis en byline desktop ~172-189
  y en la M Article Bar mobile ~92-109) por `<ShareButton slug title />` y
  `<ArticleMoreMenu slug title />`. Eliminados los imports `Share`/`Ellipsis` de
  lucide (ya no se usan inline) y los comentarios/labels obsoletos
  ('not available yet', nota 'A-002', "decorativos/sin feature"). Orden
  (clap → bookmark → share → more), `gap` (desktop `gap-[18px]`, mobile `gap-4`)
  y visibilidad responsive (`max-md:hidden` byline / `md:hidden` barra) intactos.
- `src/components/ui/post-article.test.tsx` — actualizados los 2 asserts que
  daban por hecho los botones disabled: ahora verifican que share/«...» son los
  islands reales (habilitados; el trigger «...» con `aria-haspopup=menu` +
  `aria-expanded=false`), conservando el conteo de 4 botones en la M Article Bar.

`package.json` **sin cambios** (cero dependencias nuevas). `feature_list.json`
sin tocar por el implementer (sigue `in_progress`).

## Decisiones de diseño

### URL canónica absoluta (construida en cliente)
El server component pasa solo `slug` y `title` (no construye la URL). En cliente
la URL canónica = `window.location.origin + '/post/' + slug`. No se usa
`absoluteUrl`/`SITE_URL` del server (eso es para metadata SSR): el contrato pide
explícitamente el origin del navegador.
- En `ShareButton` se calcula en el handler (`window` existe al hacer click).
- En `ArticleMoreMenu` los `<a>` (X, mailto) necesitan el `href` correcto ya en
  el DOM, y `window.location.origin` no existe en SSR. Patrón SSR-safe idéntico
  al de `theme-toggle.tsx`: estado `url` que arranca con el **path relativo**
  (`/post/<slug>`, href válido) y se promueve a absoluto en un `useEffect` al
  montar. El `setState` en effect lleva el mismo `eslint-disable-next-line
  react-hooks/set-state-in-effect` justificado que ya usa `theme-toggle` (sync
  inicial de un valor solo-cliente; el lint heurístico no distingue ese caso
  legítimo del docs de `useEffect`).

### Fallback de Web Share (ShareButton)
- Si `typeof navigator.share === 'function'` → `await navigator.share({ title,
  url })` en try/catch. Si el usuario cancela, el error es `AbortError`
  (`DOMException` con `name === 'AbortError'`) → return silencioso, **no** se cae
  al fallback ni se muestra confirmación. Cualquier otro fallo de la API nativa
  → cae al fallback de copiar.
- Sin Web Share → `await navigator.clipboard.writeText(url)` + confirmación.
  Si tampoco hay clipboard, catch silencioso (no rompe la página, el trigger
  conserva su nombre accesible).
- `aria-label` honesto: `Share this story` (prop `label` opcional para
  contextualizar). Icono lucide `Share` `h-5 w-5` `text-text-secondary`,
  consistente con clap/bookmark.

### Patrón de confirmación accesible (sin sistema de toast en el repo)
No existe toast/snackbar; el repo solo tenía `role="alert"` oculto (`sr-only`).
El contrato pide una confirmación **visible + accesible**, así que se implementa
inline mínima: un `<span role="status" aria-live="polite">` que arranca vacío y
muestra `Link copied` al copiar, auto-ocultándose a los ~2s (`setTimeout`,
limpiado en cleanup). Estilada con tokens (surface-card, border-subtle,
`rounded-lg`, `shadow-crayon`, `text-text-primary`), `absolute` bajo el icono
para no empujar la fila, transición de opacidad. Misma confirmación en
`ShareButton` (fallback de copiar) y en `ArticleMoreMenu` (Copy link).

### Menú «...» (ArticleMoreMenu) — patrón a11y del UserMenu
Extensión FUERA de Pencil (como el UserMenu f37). Reusa exactamente el patrón
del UserMenu: `useRef` + cierre por `pointerdown` fuera + cierre con `Escape` +
`role="menu"`/`role="menuitem"`, trigger con `aria-haspopup="menu"` y
`aria-expanded`. Trigger = lucide `Ellipsis` `h-5 w-5` `text-text-secondary`.
Estilo del popover idéntico al UserMenu (`absolute right-0 top-[calc(100%+8px)]
z-10 min-w-44 rounded-xl border border-border-subtle bg-surface-card p-1.5
shadow-crayon`), tokens en light y dark. Tres acciones cliente:
1. **Copy link** — `<button role="menuitem">`: copia `url` + confirmación; cierra
   el menú.
2. **Share on X** — `<a role="menuitem" target="_blank" rel="noopener
   noreferrer" href="https://twitter.com/intent/tweet?text=<enc(title)>&url=<enc(url)>">`.
3. **Share via email** — `<a role="menuitem" href="mailto:?subject=<enc(title)>&body=<enc(url)>">`.

## Fidelidad visual (b7LwnQ desktop / k2AKJQ mobile, light + dark)

**Limitación de herramienta:** las herramientas MCP `pencil` NO estaban
disponibles en la sesión del implementer (`mcp__pencil__get_editor_state` →
"No such tool available"; el toolset del subagente expone solo Read/Write/Edit/
Bash). Por tanto NO pude leer los frames b7LwnQ/k2AKJQ con `get_screenshot`/
`batch_get`/`snapshot_layout`. La fidelidad se verificó por:

1. **Invariancia estructural:** los iconos cableados reusan literalmente lo que
   ya estaba (lucide `Share`/`Ellipsis`, `h-5 w-5`, `text-text-secondary`), con
   el mismo orden y gap. No cambian de forma/tamaño/color respecto a los
   `<button disabled>` previos, que ya eran fieles a b7LwnQ/k2AKJQ. Lo único que
   cambia es que share y «...» pasan de inertes a interactivos.
2. **Screenshots reales (Playwright)** capturados a 1440×900 y 390×844:
   - `desktop byline (zoom)`: fila `clap(♥) 17 · bookmark · share(↗) · more(…)`
     en `text-text-secondary`, 20px, `gap-[18px]`, orden correcto.
   - `mobile M Article Bar (zoom)`: grupo `bookmark · share(↗) · more(…)`,
     `gap-4`, 20px, color secundario.
   - `menú «...» abierto (desktop), light`: surface-card claro, border-subtle,
     `rounded-xl`, shadow-crayon, 3 items legibles.
   - `menú «...» abierto (desktop), dark` (`colorScheme: dark`): surface-card
     oscuro, borde/texto adaptados por tokens (cero hex hardcodeado → el dark
     mode funciona), 3 items legibles. Consistente con el UserMenu.

   (Capturas en `/tmp/byline-row-zoom.png`, `/tmp/mobile-bar-zoom.png`,
   `/tmp/more-menu-light.png`, `/tmp/more-menu-dark.png` durante la sesión; los
   spec de captura eran temporales y se borraron.)

**Recomendación al reviewer:** si dispone del MCP `pencil`, re-verificar la fila
de iconos contra b7LwnQ/k2AKJQ con `get_screenshot`. No se esperan desviaciones
(iconos byte-idénticos a los previos).

## Tests

### Unit (RTL, colocados) — 14 nuevos + 33 con `post-article`

`share-button.test.tsx` (7):
- trigger con nombre accesible honesto + icono 20px; acepta `label` contextual.
- con Web Share: click invoca `navigator.share({ title, url })` con la URL
  canónica y NO copia ni confirma; `AbortError` (cancelar) no cae al fallback;
  otro error sí cae al fallback de copiar.
- sin Web Share: copia la URL canónica al portapapeles y muestra `Link copied`
  (`role=status` aria-live polite); la confirmación se auto-oculta tras ~2s.

`article-more-menu.test.tsx` (7):
- reposo: trigger Ellipsis 20px text-secondary, `aria-haspopup=menu`,
  `aria-expanded=false`, menú cerrado.
- abre con click (`aria-expanded=true`) y rinde los 3 `menuitem` en orden.
- `href` de X = intent URL con título y URL codificados, `target=_blank`,
  `rel="noopener noreferrer"`; `href` de email = mailto correcto.
- Copy link llama a clipboard + confirmación y cierra el menú.
- cierra con Escape y con click fuera.

`post-article.test.tsx` (actualizado): los islands aparecen 2× (byline + barra),
habilitados; el trigger «...» anuncia su popover.

**Nota técnica del mock de clipboard:** `userEvent.setup()` instala su propio
stub de `navigator.clipboard`, así que el espía de `writeText` se define
SIEMPRE *después* del setup (no en `beforeEach`), si no el componente llamaría al
stub de userEvent y el assert fallaría. `navigator.share`/`clipboard` se definen
con `Object.defineProperty` (configurable) sin reemplazar el navigator entero
(para no romper la referencia interna de userEvent) y se borran en `afterEach`.

### E2E (`e2e/article-actions.spec.ts`) — 2 tests × 2 projects

Camino determinista (NO depende de `navigator.share`, ausente en Chromium
headless): navega a `/post/el-rio-recuerda` (seed), abre «...», pulsa Copy link
y verifica la confirmación visible (`role=status` "Link copied") + cierre del
menú. `context.grantPermissions(['clipboard-read','clipboard-write'])` para que
`writeText` no rechace; el assert es la confirmación visible, no el contenido del
portapapeles (frágil de leer). Segundo test: el `href` de Share on X contiene la
intent con título y URL canónica codificados, `target=_blank`, rel seguro. Corre
en `desktop-1440` y `mobile-390` (el menú existe en byline y en M Article Bar).

## Resultado de `./init.sh --full`

**Todo verde:**
- Tokens: cero hex fuera de globals.css.
- Lint (neostandard) limpio.
- Typecheck (tsc --noEmit) limpio.
- Unit (vitest): 133 files, **802 passed**.
- Supabase local arriba; integración verde.
- Build de producción OK.
- E2E (playwright) verdes (incluido `article-actions.spec.ts` × 2 projects).

Sin flakes en esta corrida. Deuda de flakes de paralelismo conocida
(`progress/current.md`) no se manifestó.

## Reglas duras — cumplidas

- Solo pnpm. Cero hex fuera de globals.css (los islands usan solo tokens). TS
  estricto + neostandard. Sin dependencias nuevas (`package.json` intacto). Sin
  `console.log` de debug. No se tocó `ejemplo-harness-subagentes-main/`. El `.pen`
  no se leyó con Read/Grep (intento por MCP, no disponible en la sesión).
- Feature **NO** marcada `done`: dejada `in_progress` para el reviewer.
