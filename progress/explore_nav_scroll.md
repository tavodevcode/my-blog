# Diagnóstico: el scroll a veces queda abajo al navegar por el TopNav

**Estado:** `done`
**Bug:** Al hacer click en los links del TopNav (Stories, Topics, Authors, About),
**a veces** la página queda desplazada hacia abajo (el scroll no vuelve arriba) y
el propio nav deja de verse. Intermitente.

---

## TL;DR (causa raíz + fix mínimo)

- **Causa raíz:** la navegación cliente del TopNav pasa por una View Transition
  (`document.startViewTransition`). El reset de scroll-to-top de Next se ejecuta
  **dentro del callback** de `router.push`, que React/Next corre **dentro** del
  callback de captura de la VT (o en su microtask). El navegador toma el
  *snapshot* de la VT con el scroll AÚN en su posición vieja y, con el nuevo DOM
  ya intercambiado pero el scroll restaurado de forma asíncrona, **el orden entre
  "intercambio de DOM de la VT" y "scroll-to-top de Next" no está garantizado**.
  Cuando el scroll-to-top de Next corre *antes* de que el layout del nuevo árbol
  esté completamente medido (o la VT congela el scroll durante la animación),
  el `scrollTo(0,0)` implícito de Next **se pierde / se aplica sobre un layout que
  cambia después**, y la página queda donde estaba el scroll de la página previa.
  De ahí el "a veces": depende de timing (qué llega antes, el commit de React 19,
  el `ready` de la VT, o el reflow del contenido async tras Suspense).
  El `focusNewPageHeading` **NO es el culpable** (ver abajo): ya usa
  `preventScroll: true`.

- **Fix mínimo (1 archivo):** en `transition-router-provider.tsx`, hacer un
  **scroll-to-top explícito SOLO en navegación cross-pathname**, anclado a la
  misma señal que ya se usa para el foco (`transition.ready`, con fallback
  síncrono cuando no hay VT). Es decir, dentro del efecto de `pathname`
  (líneas 194-216), cuando NO es el mount inicial, hacer
  `window.scrollTo(0, 0)` después de que la VT haya intercambiado el DOM
  (`transition.ready.then(...)`), reutilizando el scheduler que ya espera ese
  momento. Así dejamos de depender del scroll-to-top implícito de Next (que la VT
  está puenteando) y lo hacemos nosotros, determinista, en el frame correcto.

  No regresa f51/f28/f29 (justificado abajo).

---

## 1. Los links del TopNav: rutas, TransitionLink y `scroll`

`src/components/layout/top-nav.tsx:45-50` — los 4 items apuntan a rutas
**cross-pathname**:

```
const NAV_ITEMS = [
  { label: 'Stories', href: '/' },
  { label: 'Topics',  href: '/topics', sectionPrefix: '/topic/' },
  { label: 'Authors', href: '/authors', sectionPrefix: '/author/' },
  { label: 'About',   href: '/about' },
]
```

- Se renderizan vía `NavLink` (`top-nav.tsx:114-118`), que envuelve
  `TransitionLink` (`src/components/ui/nav-link.tsx:35-47`).
- **NO pasan `scroll={false}`.** `NavLink` no setea `scroll`, así que llega
  `undefined` al `TransitionLink` y de ahí a `navigate`. Confirmado: el bug **no**
  es un `scroll={false}` mal propagado (eso sí lo tienen, a propósito, las tabs de
  f51: `src/components/ui/feed-tabs.tsx:30` y `dashboard-tabs.tsx:30`, pero esas
  son navegación **same-pathname** por query, ruta distinta del bug).
- El logo (`top-nav.tsx:105`) y el SearchPill (`top-nav.tsx:83`) también usan
  `TransitionLink` sin `scroll` → mismo comportamiento, también cross-pathname.

## 2. TransitionLink: cómo decide `scroll`

`src/components/ui/transition-link.tsx:45-68`:

- Intercepta el click (`event.preventDefault()`, línea 66) salvo: fuera del
  provider, modificadores, target externo, href externo o **hash-only**
  (`isHashOnly`, líneas 37-39/64) — estos caen al `<Link>` nativo.
- Propaga `scroll` tal cual lo recibe: `router.navigate(url, { replace, scroll })`
  (línea 67). Desde el TopNav `scroll === undefined`.

`scroll` **no se fuerza** a nada; el default de Next (scroll-to-top en
cross-pathname) es el que *debería* aplicar y es justamente el que la VT puentea.

## 3. TransitionRouterProvider: VT, foco (f28) y scroll

`src/components/providers/transition-router-provider.tsx`.

### Cómo resuelve la VT
- `navigate` (líneas 231-295): si `targetPathname === pathname` → push directo sin
  VT (f29, líneas 245-249). Si no hay soporte o reduced-motion → push directo
  (251-254). Si no, abre `document.startViewTransition(...)` cuyo callback
  devuelve una promesa que se **resuelve recién cuando cambia `pathname`**
  (líneas 265-270 + efecto 194-216). `push()` se llama al final (línea 292),
  **dentro** del scope abierto por la VT.
- El efecto de `pathname` (194-216) cierra la VT (`resolveRef.current?.()`) y
  agenda el foco.

### Dónde mueve el foco (f28) y si usa preventScroll
- `focusNewPageHeading` (57-80): enfoca `#main h1` (o `#main`) y **YA usa
  `target.focus({ preventScroll: true })`** (línea 73).
  → **El foco NO es la causa del scroll.** La hipótesis del brief ("focus sin
  preventScroll") **no aplica**: el código ya lo previene. (Bien por f28; no hay
  que tocar esto.)
- `scheduleFocusNewPageHeading` (101-156): espera `transition.ready` para el
  primer intento y luego un `MutationObserver` persigue el `<h1>` real tras el
  Suspense. Devuelve un cancelador.

### Hay algún scrollTo / reset de scroll en cross-route?
- **NO.** `grep` de `scrollTo|scrollRestoration|scroll-margin|scroll-mt` en `src`
  y `next.config.ts` → **0 resultados**. El provider **no** hace ningún
  scroll-to-top propio. Depende 100% del reset implícito de `router.push` de Next.
- `next.config.ts` **no** define `experimental.scrollRestoration` ni nada de
  scroll (solo `images`). Confirmado leyendo el archivo completo.

## 4. Comportamiento del scroll de Next aquí

- Next App Router, por defecto, hace scroll-to-top en navegación cross-pathname
  vía `router.push` (salvo `scroll: false`). El provider invoca ese `push`
  **dentro** del callback de la VT.
- El problema: con la VT activa, **el orden de (a) intercambio de DOM nuevo +
  (b) scroll-to-top de Next + (c) reflow del contenido async (Suspense/loading)**
  no es determinista. La VT congela visualmente el scroll mientras anima; si el
  reset de Next se aplica antes de que el árbol final esté medido (o se "pierde"
  porque la VT lo absorbe en el snapshot viejo), el viewport queda con el scroll
  de la página anterior. En páginas cortas/altas distintas, eso deja el nav
  fuera de vista. Como es timing, es **intermitente** ("a veces").
- El soft-nav del provider **puentea** el scroll-to-top normal de Next: lo
  envuelve en la VT, que altera el momento en que el scroll se aplica respecto al
  pintado. Ese es el puente que hay que compensar con un reset explícito.

## 5. Causa raíz concreta + FIX MÍNIMO

### Causa raíz
La navegación cross-pathname del TopNav corre el `router.push` de Next dentro de
la View Transition. El scroll-to-top implícito de Next y el intercambio de DOM de
la VT compiten por el orden de ejecución; cuando el reset llega "tarde" respecto
al snapshot/animación de la VT, **no se aplica al viewport final** y la página
queda con el scroll de la ruta previa, tapando el nav. No interviene el foco (ya
usa `preventScroll: true`).

### Fix mínimo propuesto (un solo archivo y función)
**Archivo:** `src/components/providers/transition-router-provider.tsx`
**Función:** el efecto de `pathname` (líneas 194-216) — o un helper análogo a
`scheduleFocusNewPageHeading`.

Hacer scroll-to-top explícito SOLO en navegación cross-pathname (que es justo
cuando este efecto corre con `didMountRef` ya en `true`), anclado a
`transition.ready` para pegarlo al frame del intercambio de DOM (igual que el
foco). Esbozo:

```ts
// dentro del efecto de pathname, tras el guard de didMountRef:
const transition = transitionRef.current
transitionRef.current = null

const scrollToTop = () => { if (typeof window !== 'undefined') window.scrollTo(0, 0) }
if (transition?.ready !== undefined) {
  transition.ready.then(scrollToTop, scrollToTop)
} else {
  scrollToTop()
}

return scheduleFocusNewPageHeading(transition?.ready)
```

(Idealmente se factoriza para no consumir `transitionRef` dos veces; p. ej. leer
`transition` una vez y pasar tanto a `scrollToTop` como a
`scheduleFocusNewPageHeading`.)

**Por qué este punto:** el efecto de `pathname` solo corre tras un commit real de
ruta nueva; el guard `didMountRef` (203-206) lo excluye en el mount inicial (no
roba scroll en SSR/carga, igual que no roba foco). Anclar a `transition.ready`
garantiza que el `scrollTo` cae después de que la VT intercambió el DOM, no antes.

### Alternativa (más simple, menos precisa)
Forzar el reset por la vía de Next: que el TopNav/NavLink NO use `scroll={false}`
(ya es así) **y** que `navigate` haga `window.scrollTo(0,0)` tras el `push` en la
rama cross-pathname. Pero hacerlo en `navigate` (antes del commit) puede correr
demasiado pronto (el DOM nuevo aún no está). Por eso es preferible anclarlo a
`transition.ready` en el efecto de `pathname`.

---

## Por qué NO regresa f51 / f28 / f29

- **f51 (tabs no deben saltar arriba):** las tabs de feed/dashboard navegan
  **same-pathname** (cambian query). En `navigate`, ese caso sale por la rama
  `targetPathname === pathname` → `push` directo, **sin** abrir VT y **sin**
  llegar al efecto de scroll (líneas 245-249). Además el efecto de `pathname`
  **no se dispara** si el pathname no cambia. El `scrollTo(0,0)` propuesto vive en
  el efecto de `pathname` (cross-pathname) → **nunca corre para las tabs**. f51
  intacta.
- **f28 (foco al h1/main para a11y):** no se toca `focusNewPageHeading` ni el
  scheduler; el foco sigue yendo al `<h1>`/`<main>` con `preventScroll: true`. El
  `scrollTo(0,0)` y el `focus({ preventScroll: true })` **no compiten**: el scroll
  lo movemos nosotros a (0,0) explícitamente; el foco no provoca scroll. a11y
  intacta.
- **f29 (no abrir VT si pathname destino == actual):** el fix vive después de la
  decisión de VT y solo en cross-pathname; la rama same-pathname (f29) sigue
  haciendo push directo sin VT. Intacta.

## Riesgos de regresión / consideraciones

- **Páginas con scroll intencional a media página tras navegar** (p. ej. navegar a
  `/post/[slug]#seccion`): un href con hash **cross-pathname** debería respetar el
  ancla. Mitigación: si el href destino trae hash (`url.hash`), **no** forzar
  `scrollTo(0,0)` (dejar que el ancla mande). Conviene pasar esa señal al efecto
  (p. ej. un ref `skipScrollResetRef`) o detectarlo en `navigate`. Hoy los links
  del TopNav no llevan hash, pero el provider es genérico → cubrir el caso evita
  romper deep-links con ancla.
- **`replace` con `scroll: false` explícito** (si algún caller lo pide a propósito,
  como las tabs): respetar `scroll === false` y NO resetear. El efecto debería
  consultar la opción `scroll` de la navegación en curso (guardarla en un ref al
  llamar `navigate`) y saltarse el `scrollTo` cuando sea `false`. Esto preserva el
  contrato de f51 incluso si en el futuro una tab fuese cross-pathname.
- **No usar scroll-margin/scroll-padding como fix:** no hay ninguno hoy; meterlo
  afectaría también al skip-link y al foco. El fix correcto es el reset explícito
  anclado al frame de la VT, no CSS.

## Cómo testearlo

- **Unit (vitest, `transition-router-provider.test.tsx`):**
  - Mockear `window.scrollTo` (`vi.fn()`), simular VT con
    `ready: Promise.resolve()`, cambiar `pathname` de `/` a `/about` y assert que
    `scrollTo` se llamó con `(0,0)` tras `ready`.
  - Caso same-pathname (query): assert que `scrollTo` **NO** se llama (protege f51).
  - Caso mount inicial: assert que `scrollTo` **NO** se llama (no roba scroll en
    carga).
  - Caso `scroll: false` explícito: assert que `scrollTo` **NO** se llama.
  - Mantener verdes los tests de foco existentes (siguen pasando: no se toca el
    scheduler ni `preventScroll`).
- **E2E (Playwright, `e2e/`):** en viewport desktop, hacer scroll hacia abajo en
  `/` (home larga), click en "About" del TopNav, y assert
  `window.scrollY === 0` y que el TopNav está visible (`toBeInViewport`). Repetir
  para Topics/Authors. Para cubrir el "a veces", correr el flujo en bucle (varias
  navegaciones encadenadas Stories→Topics→Authors→About→Stories) y assert
  `scrollY === 0` tras cada una.
  - Regresión f51: en `/` (o `/dashboard`), scrollear, click en una tab de feed,
    assert que `scrollY` **NO** se resetea a 0 (sigue donde estaba).

## Archivos relevantes (paths absolutos)

- `/Users/gustavo/repositories/my-blog/.claude/worktrees/suspicious-bhaskara-67f831/src/components/providers/transition-router-provider.tsx` (efecto pathname 194-216; navigate 231-295; focus 57-80/101-156) ← **archivo a tocar**
- `/Users/gustavo/repositories/my-blog/.claude/worktrees/suspicious-bhaskara-67f831/src/components/ui/transition-link.tsx` (intercepta click; propaga scroll 45-68)
- `/Users/gustavo/repositories/my-blog/.claude/worktrees/suspicious-bhaskara-67f831/src/components/ui/nav-link.tsx` (no setea scroll)
- `/Users/gustavo/repositories/my-blog/.claude/worktrees/suspicious-bhaskara-67f831/src/components/layout/top-nav.tsx` (NAV_ITEMS 45-50; cross-pathname, sin scroll=false)
- `/Users/gustavo/repositories/my-blog/.claude/worktrees/suspicious-bhaskara-67f831/src/components/ui/feed-tabs.tsx:30` y `dashboard-tabs.tsx:30` (f51: scroll=false, same-pathname — NO tocar)
- `/Users/gustavo/repositories/my-blog/.claude/worktrees/suspicious-bhaskara-67f831/next.config.ts` (sin scrollRestoration; solo images)
- `/Users/gustavo/repositories/my-blog/.claude/worktrees/suspicious-bhaskara-67f831/src/app/(main)/layout.tsx` (chrome: TopNav + children + Footer)
- `/Users/gustavo/repositories/my-blog/.claude/worktrees/suspicious-bhaskara-67f831/src/components/providers/transition-router-provider.test.tsx` (tests a extender)
