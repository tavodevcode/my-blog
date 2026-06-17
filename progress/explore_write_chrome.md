# Explore — Chrome de la pantalla Write (`/write`): por qué no hay "back to dashboard" ni UserMenu

Frame Pencil: `Mkyd0` (desktop) / `P9L6xs` (mobile). Feature 10 ("Pantalla Write Post", status `done`).

## TL;DR causa raíz

`/write` vive en el route group **`(editor)`**, cuyo layout es un passthrough puro
(`return <>{children}</>`) — NO monta `TopNav` ni `MobileNav`, que son los únicos lugares
donde se renderiza `UserMenu` (las 4 entradas Dashboard/Your Library/Settings/Sign out de la
f37). El editor dibuja su propia **Editor Bar** con un avatar **decorativo** (`BarAvatar`,
un `<span>`/`Avatar`, NO un botón, sin dropdown). Por eso en `/write` el avatar no ofrece
menú y no hay ningún enlace al dashboard: los únicos "salir" son el logo `gusblog` (desktop)
y la `X` (mobile), y **ambos navegan a `/` (home), no a `/dashboard`**.

---

## 1. Layout que usa `/write`

- Ruta: `src/app/(editor)/write/page.tsx`. Está en el route group **`(editor)`**, NO en `(main)`.
- **`src/app/(editor)/layout.tsx:1-10`** — passthrough explícito:
  ```
  // El frame Write Post (Mkyd0) NO lleva Top Nav ni Footer: trae su propio
  // Editor Bar (lo renderiza WriteEditor). Este grupo deja pasar solo el
  // contenido, igual que (auth); por eso /write no vive en (main).
  export default function EditorLayout ({ children }) { return <>{children}</> }
  ```
- Comparación — **`src/app/(main)/layout.tsx:27-39`** SÍ monta el chrome común:
  - `TopNav user={user}` (desktop, `max-md:hidden`) — línea 30
  - `MobileNav user={user}` (mobile) — línea 32
  - `Footer` (desktop) — línea 35
  - `TabBar` — línea 37
  - Lee la sesión server-side (`getSessionProfile`, líneas 21-25) y pasa `user` a los navs.
- `page.tsx` solo envuelve en `<main id='main'>` y renderiza `<WriteEditor .../>`
  (`page.tsx:60-70`). No hay `layout.tsx` propio dentro de `write/`.

**Conclusión P1:** `/write` está deliberadamente fuera de `(main)` para ir a pantalla
completa con su Editor Bar; por diseño no hay TopNav/Footer/TabBar/MobileNav ahí.

## 2. Chrome que ve el usuario en `/write` — la Editor Bar

Todo vive en **`src/components/ui/write-editor.tsx`**. La Editor Bar es el `<header>` de las
líneas **219-256**. Controles actuales:

- **Logo `gusblog`** (desktop) → `TransitionLink href='/'` (línea 230). Navega a **home**, no al dashboard.
- **`X` "Close editor"** (mobile, `max-md:flex`) → `TransitionLink href='/'` (líneas 223-229). También a **home**.
- **DraftBadge** "Draft" / "Draft saved 2:35 PM" (líneas 82-89, 234-236).
- **Botón "Save draft"** secondary (`formAction={saveAction}`, desktop, líneas 239-247).
- **Botón "Publish"** primary (líneas 248-250).
- **Toggle Write|Preview (f44):** `ModeTabs` (líneas 119-147), pero NO está en la Editor Bar
  — vive en la cabecera de la columna del editor (línea 265), debajo del header.
- **`BarAvatar`** (desktop, `max-md:hidden`, líneas 251-253).

**El avatar de la Editor Bar es decorativo** — `BarAvatar` (definición líneas **91-105**) es
un `<span>`/`<Avatar>` sin `onClick`, sin `aria-haspopup`, sin dropdown. NO es el `UserMenu`.
La barra **no tiene avatar con menú, ni enlace de salida hacia rutas protegidas**. La sidebar
"Story settings" (líneas 323-403: tags, visibility, date picker f45, contadores) es solo de
metadatos del post, no de navegación.

## 3. UserMenu (f37) — qué entradas tiene y dónde se monta

- **`src/components/layout/user-menu.tsx`** (componente `wcsxw`). Es un `<button>` con menú
  accesible (`role=menu`, cierre por pointerdown/Escape). Entradas (líneas 78-110):
  1. **Dashboard** → `/dashboard` (líneas 78-85)
  2. **Your Library** → `/library` (líneas 86-93)
  3. **Settings** → `/settings` (líneas 94-101)
  4. **Sign out** → `<form action={signOut}>` (líneas 102-110)
- Se monta en **dos** sitios, ambos dentro de `(main)`:
  - `src/components/layout/top-nav.tsx:134` — `<UserMenu name={...} avatarUrl={...} />` (desktop, con sesión).
  - `src/components/layout/mobile-nav.tsx:165` — `<UserMenu ... size={30} />` (mobile, con sesión).
- Feature 37 (`feature_list.json:490-501`, status `done`) añadió Dashboard + Your Library
  al UserMenu precisamente porque `/dashboard` no era alcanzable desde la UI. Pero el fix
  vivió **solo en el UserMenu**, que solo se renderiza en TopNav/MobileNav.

**Causa raíz confirmada (P3):** en `/write` no aparecen esas entradas porque **no se monta
TopNav ni MobileNav** (layout `(editor)` passthrough), luego **`UserMenu` nunca se instancia**
en esa ruta. El avatar que sí se ve (`BarAvatar`) es otro componente, sin menú.

## 4. ¿Hay hoy algún enlace "back"/"Dashboard"/logo fuera del editor?

- Sí, dos, pero ambos van a **home `/`**, no al dashboard:
  - Logo `gusblog` desktop → `/` (`write-editor.tsx:230`).
  - `X` close mobile → `/` (`write-editor.tsx:223-229`).
- No existe ningún "← Dashboard", ni `BackButton`, ni enlace a `/dashboard` en el editor
  (grep en `write-editor.tsx`: 0 referencias a Dashboard/ArrowLeft/back-button).
- Existe un componente reutilizable **`src/components/ui/back-button.tsx`** (`ArrowLeft`,
  `router.back()`), pero solo lo usa la M Article Bar del lector; **no** está en el editor.

## 5. Puntos de integración para el fix (NO implementado)

Objetivo: (a) un "volver al dashboard" coherente con `Mkyd0`, y (b) que el avatar del editor
ofrezca el UserMenu completo. Ambos cambios caben en **`write-editor.tsx`** (el editor es el
dueño de su chrome; no hace falta tocar el layout `(editor)`).

### (a) "Back to dashboard" en la Editor Bar
- **Desktop:** en el bloque izquierdo del header (`write-editor.tsx:222-237`, el `div.flex.items-center.gap-4`),
  junto/antes del logo `gusblog` (línea 230). Opciones de diseño coherentes con la barra:
  - Apuntar el logo a `/dashboard` en vez de `/` (cambio mínimo, 1 línea: 230), o
  - Añadir un `TransitionLink href='/dashboard'` con icono `ArrowLeft` (lucide, ya usado en
    `back-button.tsx`) + "Dashboard" antes del logo. Más explícito y fiel al patrón de salida.
- **Mobile:** la `X` "Close editor" (líneas 223-229) hoy va a `/`. Para "volver al dashboard"
  bastaría cambiar su `href` a `/dashboard` (1 línea: 226). Semánticamente "cerrar el editor"
  → "volver a tus historias" (dashboard) es razonable.

### (b) UserMenu completo en el editor
- Reemplazar el `BarAvatar` decorativo por el `UserMenu` real en el bloque derecho del header:
  - **`write-editor.tsx:251-253`** (`<span className='flex max-md:hidden'><BarAvatar user={user} /></span>`)
    → `<UserMenu name={user.name} avatarUrl={user.avatarUrl} />` (import desde
    `@/components/layout/user-menu`). `UserMenu` ya cubre desktop y mobile (size configurable)
    y trae las 4 entradas Dashboard/Your Library/Settings/Sign out.
  - `WriteEditorUser` (líneas 35-38) ya tiene `name` + `avatarUrl`, que es exactamente el shape
    que `UserMenu` necesita → no hace falta cambiar props ni la page.
  - Con esto, "back to dashboard" queda cubierto también por la entrada Dashboard del propio
    menú (puede bastar como única solución, o combinarse con (a) para un acceso más directo).
  - `BarAvatar` (líneas 91-105) quedaría sin uso y podría eliminarse.
- Nota mobile: hoy `BarAvatar` es `max-md:hidden` (no se ve en mobile). Si se monta `UserMenu`
  habría que decidir si exponerlo también en la barra mobile (junto a la `X`) o dejar el
  acceso al dashboard solo vía la `X`→`/dashboard`. Decisión de UI a tomar en implementación.

### Tests a tocar
- `src/components/ui/write-editor.test.tsx` (rinde el editor; habría que cubrir el nuevo
  control de salida y/o el UserMenu montado).
- `src/components/layout/user-menu.test.tsx` ya valida las 4 entradas (f37) — reutilizable.

## Archivos clave (rutas absolutas)
- `/Users/gustavo/repositories/my-blog/.claude/worktrees/suspicious-bhaskara-67f831/src/app/(editor)/layout.tsx`
- `/Users/gustavo/repositories/my-blog/.claude/worktrees/suspicious-bhaskara-67f831/src/app/(editor)/write/page.tsx`
- `/Users/gustavo/repositories/my-blog/.claude/worktrees/suspicious-bhaskara-67f831/src/app/(main)/layout.tsx`
- `/Users/gustavo/repositories/my-blog/.claude/worktrees/suspicious-bhaskara-67f831/src/components/ui/write-editor.tsx`
- `/Users/gustavo/repositories/my-blog/.claude/worktrees/suspicious-bhaskara-67f831/src/components/layout/user-menu.tsx`
- `/Users/gustavo/repositories/my-blog/.claude/worktrees/suspicious-bhaskara-67f831/src/components/layout/top-nav.tsx`
- `/Users/gustavo/repositories/my-blog/.claude/worktrees/suspicious-bhaskara-67f831/src/components/layout/mobile-nav.tsx`
- `/Users/gustavo/repositories/my-blog/.claude/worktrees/suspicious-bhaskara-67f831/src/components/ui/back-button.tsx` (reutilizable para el back)
