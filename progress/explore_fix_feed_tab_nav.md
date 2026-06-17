# Explore: fix salto al tope al cambiar pestaña del feed (Latest/Popular/Following)

## TL;DR de la causa

Al clicar una pestaña del feed se navega a la **misma pathname `/`** (solo cambia
`?feed=`). El provider (f28/f29) detecta el same-pathname y hace `push` directo
SIN abrir View Transition y SIN mover el foco (el efecto de `pathname` ni
siquiera se dispara porque `usePathname()` no cambia con el query). Por tanto el
"regresa al inicio" **NO** lo causa el foco-a-h1 de la f28: lo causa el
**scroll-to-top por defecto de Next** al hacer `router.push`, porque los
`TransitionLink` de las tabs no pasan `scroll={false}` y la cadena propaga
`scroll: undefined` hasta `router.push(href, { scroll: undefined })`.

---

## 1) Tabs del feed y cómo navegan

Archivo: `src/components/ui/feed-tabs.tsx`

- Las tabs son `TransitionLink` (`feed-tabs.tsx:25-43`), envueltas en `TabLink`.
- Hrefs (líneas 11-15):
  - Latest → `'/'`
  - Popular → `'/?feed=popular'`
  - Following → `'/?feed=following'`
  Todas comparten pathname `/`; solo cambia el searchParam.
- **NO pasan `scroll={false}`** ni ninguna prop equivalente. El `<TransitionLink>`
  de `TabLink` solo recibe `href`, `aria-current` y `className`
  (`feed-tabs.tsx:25-29`).
- Quién las renderiza: el home `src/app/(main)/(home)/page.tsx:247`
  (`<FeedTabs active={activeTab} />`), dentro de `<main id='main' tabIndex={-1}>`
  (`page.tsx:243`). La grid del feed (`FeedGrid`) está debajo, en la misma
  `<section id='latest'>` (`page.tsx:246-251`).

### ¿`TransitionLink` soporta/propaga `scroll`?

Archivo: `src/components/ui/transition-link.tsx`

- **Sí, ya lo soporta y lo propaga**. `TransitionLinkProps = ComponentProps<typeof Link>`
  (`transition-link.tsx:7`), así que `scroll` es una prop válida.
- Lo desestructura (`transition-link.tsx:48`), lo pasa al `<Link>` nativo para el
  caso de fallback (`transition-link.tsx:74`) y lo reenvía al provider en la ruta
  interceptada: `router.navigate(url, { replace, scroll })` (`transition-link.tsx:67`).
- En el provider, `navigate` lo recibe (`transition-router-provider.tsx:233`) y lo
  pasa tal cual a `router.push(href, { scroll })` / `router.replace(href, { scroll })`
  (`transition-router-provider.tsx:236-238`).
- **Consecuencia clave**: como las tabs NO pasan `scroll`, llega `scroll: undefined`
  hasta `router.push`. En Next, `scroll` por defecto es `true` ⇒ scroll-to-top.
  Esto está confirmado en los tests, que asertan `push` llamado con
  `{ scroll: undefined }` (`transition-router-provider.test.tsx:55,70,86,100,115,132`)
  y que `scroll: false` se respeta cuando se pasa explícito
  (`transition-router-provider.test.tsx:135-145`).

---

## 2) ¿El provider mueve el foco/scroll en cambios de solo-query?

Archivo: `src/components/providers/transition-router-provider.tsx`

- El foco se dispara EXCLUSIVAMENTE desde el efecto sobre `pathname`
  (`transition-router-provider.tsx:194-216`), que llama a
  `scheduleFocusNewPageHeading(...)` (`:215`).
- `pathname` viene de `usePathname()` (`:173`). **`usePathname()` NO incluye los
  searchParams**, así que al cambiar solo `?feed=` el valor de `pathname` (`/`) no
  cambia ⇒ el efecto NO se re-ejecuta ⇒ `focusNewPageHeading` NO corre en cambios
  de query. (Confirmado por la lógica; el deps array es `[pathname]` en `:216`.)
- Además, `navigate` tiene la rama same-page de la f29 que detecta "mismo pathname"
  y hace `push` directo **sin** abrir View Transition:
  - `resolveTargetPathname(href)` resuelve el pathname destino ignorando query/hash
    (`transition-router-provider.tsx:162-169`).
  - Guard: `if (targetPathname !== null && targetPathname === pathname) { push(); return }`
    (`transition-router-provider.tsx:245-249`). El comentario lo dice explícito:
    "Navegación same-page (cambio de hash o de query sin cambiar de ruta)".
  - Esta es **exactamente la rama reutilizable** que cubre el cambio de tab: el
    cambio de `?feed=` cae aquí (igual que el `#latest` hash-only de la f29). Hay
    test directo: "mismo pathname con query distinta: NO abre View Transition"
    (`transition-router-provider.test.tsx:103-116`).
- `focusNewPageHeading` usa `target.focus({ preventScroll: true })`
  (`transition-router-provider.tsx:73`), o sea que aun cuando corriera, NO scrollea.
  El comentario de `:44-45` lo confirma ("preventScroll evita pelear con la
  restauración de scroll del router"). Por tanto el foco no es el culpable del
  salto ni en navegaciones normales.

---

## 3) ¿Quién causa el "regresa al inicio"?

**El scroll-to-top por defecto de Next en `router.push`, NO el foco de la f28.**

Evidencia:
- El cambio de tab es same-pathname ⇒ entra por el guard de `:245-249` y solo
  ejecuta `push()` (`:234-240`), que es `router.push('/?feed=...', { scroll: undefined })`.
- Con `scroll` undefined/true, Next resetea el scroll al tope tras la navegación
  soft. Ese es el salto observado.
- El foco-a-h1 (`scheduleFocusNewPageHeading`) está gobernado por el efecto de
  `pathname` (`:194-216`), que NO se dispara en cambios de solo-query ⇒ no
  interviene. Y aunque interviniera, usa `preventScroll: true` (`:73`) ⇒ no
  movería el scroll. Doble razón para descartarlo.
- Nota de fidelidad: el home `<main>` no contiene `<h1>` propio (el `<h1>` vive en
  `<Hero>`); irrelevante para el bug porque la rama de foco ni corre aquí.

---

## 4) Fix mínimo propuesto (sin implementar)

Objetivo: que al cambiar de pestaña se actualice el feed **sin saltar al tope**.
La infraestructura ya soporta `scroll={false}` end-to-end; solo falta pasarlo.

### Opción A (recomendada, mínima y localizada) — pasar `scroll={false}` en las tabs

Punto de integración único:

- `src/components/ui/feed-tabs.tsx:25-29`: añadir `scroll={false}` al
  `<TransitionLink>` de `TabLink`.

  ```tsx
  // feed-tabs.tsx, dentro de TabLink (~línea 25)
  <TransitionLink
    href={href}
    scroll={false}
    aria-current={active ? 'page' : undefined}
    className='flex flex-col gap-2 pr-7 max-md:pr-5'
  >
  ```

Por qué basta:
- `TransitionLink` ya propaga `scroll` → `router.navigate` → `router.push`
  (`transition-link.tsx:48,67` y `transition-router-provider.tsx:233,238`).
- La rama same-pathname ya hace `push` directo con esas opciones
  (`transition-router-provider.tsx:245-249`), así que `router.push('/?feed=...', { scroll: false })`
  conserva la posición de scroll. No hace falta tocar el provider.
- No afecta navegaciones entre rutas distintas (esas tabs siempre apuntan a `/`).

Riesgo: ninguno funcional. Posible ajuste de un test de `feed-tabs` si asertara
props del link, pero los tests actuales de `feed-tabs.test.tsx` validan
label/aria-current, no `scroll` (verificar al implementar).

### Opción B (defensa en profundidad, opcional) — no robar foco en same-pathname

No es necesaria para este bug (el foco ya no corre en cambios de query, y usa
`preventScroll`), pero si se quisiera blindar de forma explícita el "no mover foco
cuando solo cambia el query":

- El efecto de `pathname` (`transition-router-provider.tsx:194-216`) ya está
  naturalmente protegido porque `usePathname()` no cambia con el query. No requiere
  cambios. Documentar esto basta; añadir lógica extra sería redundante.

### Recomendación

Aplicar **solo la Opción A** (`scroll={false}` en `feed-tabs.tsx:25`). Es el fix
mínimo, usa una capacidad ya existente y resuelve el salto. La Opción B no aporta
sobre el comportamiento ya correcto del provider.

### Consistencia (fuera de alcance, a confirmar por el implementer)

Cualquier otra tab "same-pathname por query" del repo (p. ej. dashboard `?tab=`,
search `?q=`) tendría el mismo salto si usa `TransitionLink` sin `scroll={false}`.
No es parte de la feature 49, pero conviene revisarlo si se quiere homogeneizar.
