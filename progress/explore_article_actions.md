# Explore — Article Action Buttons & Reusable Infrastructure

> Exploración de estado actual de los botones de acción del lector de artículos
> (Share, More Options/...) y sistemas reusables de notificaciones y clipboard.
> Fecha: 2026-06-17.

## 1. Share y More Options ("...") en post-article.tsx

### Desktop (byline): líneas 172–189

```jsx
// Línea 172–180: Share button
<button
  type='button'
  disabled
  aria-label='Share (not available yet)'
  title='Sharing is not available yet'
  className='text-text-secondary'
>
  <Share aria-hidden='true' className='h-5 w-5' />
</button>

// Línea 181–189: Ellipsis button (More options)
<button
  type='button'
  disabled
  aria-label='More options (not available yet)'
  title='More options are not available yet'
  className='text-text-secondary'
>
  <Ellipsis aria-hidden='true' className='h-5 w-5' />
</button>
```

**Estado actual:**
- Ambos botones: `disabled` (no hay backend)
- Ambos usan lucide-react: `Share` (20px) y `Ellipsis` (20px)
- Accesibilidad honesta: `aria-label` y `title` comunican el estado "not available yet"
- El icono lleva `aria-hidden='true'` (el botón lleva la etiqueta)
- Clase de color: `text-text-secondary` (sin cambios visuales en hover/disabled)
- **Posición en byline:** Dentro de `<div className='flex items-center gap-[18px] max-md:hidden'>` (línea 163)
  - Ordenados: ClapButton → BookmarkButton → Share → Ellipsis (de izquierda a derecha)
  - El gap es `[18px]` entre iconos (estándar del diseño b7LwnQ)

### Mobile (M Article Bar): líneas 92–109

```jsx
// M Article Bar (solo mobile, <768px)
<div className='flex w-full items-center justify-between px-4 md:hidden'>
  <BackButton />
  <div className='flex items-center gap-4'>
    <BookmarkButton postId={engagement.postId} bookmarked={engagement.bookmarked} />
    {/* Share — línea 92–100 */}
    <button
      type='button'
      disabled
      aria-label='Share (not available yet)'
      title='Sharing is not available yet'
      className='text-text-secondary'
    >
      <Share aria-hidden='true' className='h-5 w-5' />
    </button>
    {/* Ellipsis — línea 101–109 */}
    <button
      type='button'
      disabled
      aria-label='More options (not available yet)'
      title='More options are not available yet'
      className='text-text-secondary'
    >
      <Ellipsis aria-hidden='true' className='h-5 w-5' />
    </button>
  </div>
</div>
```

**Nota:** En mobile, los botones de acción (bookmark, share, ellipsis) viven en la
barra superior (M Article Bar) junto a Back. El gap es `4` (más compacto).

### Estructura de componente

- **Archivo:** `/src/components/ui/post-article.tsx` (líneas 1–273)
- **Inline en post-article.tsx**: Los botones Share y Ellipsis son JSX plano, **NO
  exportados a un componente cliente separado**.
- **Byline vive en:** `<header className='...'>` (línea 114), dentro de una
  `<div>` que agrupa avatar + meta a la izq, iconos a la derecha (línea 163).
- **Es un Server Component puro**: `post-article.tsx` no tiene `"use client"`.

---

## 2. Patrón de "cliente island" del Bookmark Button (Feature 11 working)

### Archivo y firma

**Ubicación:** `/src/components/ui/bookmark-button.tsx` (líneas 1–68)

```typescript
'use client'  // Línea 1

export interface BookmarkButtonProps {
  postId: string
  bookmarked: boolean
  size?: 'byline' | 'card'  // byline: 20px | card: 18px
  label?: string
  className?: string
}

export function BookmarkButton ({
  postId,
  bookmarked,
  size = 'byline',
  label = 'Bookmark this story',
  className = '',
}: BookmarkButtonProps) { ... }
```

### Cómo funciona la isla cliente

1. **`"use client"` en línea 1**: El componente es interactivo.
2. **Props recibidos:**
   - `postId: string` — el ID del post (desde `engagement.postId` en post-article)
   - `bookmarked: boolean` — estado inicial (desde `engagement.bookmarked`)
   - `size` — opcional: `'byline'` (20px) o `'card'` (18px)
   - `label` — texto accesible (default: "Bookmark this story")
3. **Estado local (línea 31–33):**
   ```typescript
   const [saved, setSaved] = useState(bookmarked)
   const [error, setError] = useState<string | null>(null)
   const [pending, startTransition] = useTransition()
   ```
4. **Server Action invocada (línea 5, 36–44):**
   ```typescript
   import { toggleBookmark } from '@/lib/actions/engagement'
   
   const handleToggle = () => {
     startTransition(async () => {
       const result = await toggleBookmark(postId)  // Server Action
       if (!result.ok) {
         setError(result.error)
         return
       }
       setError(null)
       setSaved(result.bookmarked)
     })
   }
   ```
5. **Redirect anónimo:** La Server Action `toggleBookmark` en `/src/lib/actions/engagement.ts`
   (línea 38–50) verifica sesión:
   ```typescript
   const { data: { user } } = await supabase.auth.getUser()
   if (user === null) redirect('/signin')
   ```
   → Si no hay usuario, redirige a `/signin` antes de intentar el toggle.

### Composición en post-article.tsx

- **Desktop byline (línea 169):**
  ```jsx
  <BookmarkButton postId={engagement.postId} bookmarked={engagement.bookmarked} />
  ```
- **Mobile M Article Bar (línea 89):**
  ```jsx
  <BookmarkButton postId={engagement.postId} bookmarked={engagement.bookmarked} />
  ```

### Comportamiento visual

- **Sin guardar:** `className` → `text-text-secondary`
- **Guardado:** `className` → `text-accent-primary` + `fill-current` en el ícono
- **En vuelo:** `disabled={pending}` (desactiva mientras la action está activa)
- **Error:** Mostrado como `<span role='alert' className='sr-only'>{error}</span>`
  (línea 64)

---

## 3. Sistema de toast / notificación / aria-live

### Hallazgo: NO existe biblioteca de toast dedicada

- **No hay:** Sonner, React Hot Toast, ni equivalente en `package.json`
- **Patrón existente:** Errores se comunican vía **`role="alert"` ocultos (`sr-only`)**

### Ubicaciones donde se usa `role='alert'`

1. **BookmarkButton (línea 64):**
   ```jsx
   {error !== null && <span role='alert' className='sr-only'>{error}</span>}
   ```
2. **ClapButton (línea 60):**
   ```jsx
   {error !== null && <span role='alert' className='sr-only'>{error}</span>}
   ```
3. **FollowButton (línea 66):**
   ```jsx
   {error !== null && <span role='alert' className='sr-only'>{error}</span>}
   ```
4. **Otros componentes de form:**
   - `signup-form.tsx` (línea 23)
   - `reset-password-form.tsx` (línea 22)
   - `account-settings-form.tsx` (línea 30)
   - `settings-text-field.tsx` (línea 112)
   - `new-password-form.tsx` (línea 23)
   - `resend-email-form.tsx` (línea 26)
   - `signin-form.tsx` (línea 26)
   - `story-row-menu.tsx` (línea 151, 167)
   - `write-editor.tsx` (línea 284)
   - `profile-settings-form.tsx` (línea 40)
   - `cover-image-picker.tsx` (línea 151, pero con visible class)

### Patrón de notificación actual

- **Accesible:** Los errores se anuncian a lectores de pantalla via `role="alert"`
- **Oculto visualmente:** Usa clase `sr-only` (display: none, pero legible para AT)
- **Sin componente global:** Cada componente gestiona su propio estado de error
- **Sin toast visual:** No hay notificación visual en pantalla (solo accesible)

### Conclusión

**NO existe un sistema de toast/snackbar visual.** Los errores solo se comunican
a través de `role="alert"` accesible. Si se quiere agregar un toast visual para
"Bookmarked!" o errores visibles, habría que **crear un nuevo componente o
patrón de notificación**.

---

## 4. Utilidades de clipboard / compartir

### Hallazgo: NO existe implementación de `navigator.clipboard` o `navigator.share`

- **Grep exhaustiva:** No hay `navigator.clipboard`, `writeText`, `navigator.share`,
  ni `copy` en el código fuente (solo en comentarios de tests).
- **Buttons disabled:** Los botones Share y Ellipsis están deshabilitados
  explícitamente, sin plumbing de compartir.

### Qué SÍ existe

- **Share y Ellipsis son botones honestamente deshabilitados** (líneas 92–109,
  172–189 de post-article.tsx).
- No hay *skeleton* de utilidad, solo comentario en el código de aceptación
  (A-002) que indica que es intencional.

### Para implementar Share/Clipboard

Habría que crear:

1. **Opción A (nativa):** Una utilidad simple en `/src/lib/share.ts`:
   ```typescript
   // Usar navigator.clipboard.writeText() para copiar link
   // Usar navigator.share() para compartir nativa (móvil)
   // Sin dependencias nuevas (cero-deps principle de architecture.md)
   ```
2. **Opción B (con biblioteca):** Agregar una lib de toast + compartir
   (violaría la regla "cero deps nuevas sin justificación" de architecture.md).

---

## 5. Dependencias relevantes (package.json)

### Versiones actuales

```json
"dependencies": {
  "lucide-react": "^1.17.0",
  "next": "16.2.9",
  "react": "19.2.4",
  "react-dom": "19.2.4",
  "react-markdown": "^10.1.0",
  "remark-gfm": "^4.0.1",
  "@supabase/ssr": "^0.12.0",
  "@supabase/supabase-js": "^2.108.1"
}
```

### Relevancia

- **lucide-react 1.17.0:** Proporciona `Share` y `Ellipsis` (y `HandHeart`,
  `Bookmark`).
- **No hay biblioteca de toast.** Errores se comunican via `role="alert"`.
- **Cero dependencias nuevas:** La arquitectura (docs/architecture.md, línea 73)
  prohíbe deps nuevas sin justificación en `progress/current.md`.

### Convención

**De docs/architecture.md (línea 73):**
```
- ❌ Dependencias nuevas sin justificarlas en `progress/current.md`.
```

Y de docs/conventions.md: solo pnpm, TypeScript estricto, Tailwind CSS 4 +
tokens en `globals.css`, sin hex literals fuera del CSS.

---

## 6. Resumen de hallazgos

| Componente | Estado | Ubicación | Notas |
|---|---|---|---|
| **Share button** | Disabled, honesto | post-article.tsx:92–100 (mobile), 172–180 (desktop) | Icono lucide `Share` 20px, `aria-label`, sin backend |
| **Ellipsis button** | Disabled, honesto | post-article.tsx:101–109 (mobile), 181–189 (desktop) | Icono lucide `Ellipsis` 20px, `aria-label`, sin backend |
| **Bookmark button** | Working | bookmark-button.tsx (cliente island) | `"use client"`, llama `toggleBookmark()` Server Action, redirect `/signin` anónimo |
| **Clap button** | Working | clap-button.tsx (cliente island) | `"use client"`, llama `clapPost()` Server Action, contador real desde DB |
| **Toast/notificación** | NO existe | — | Errores via `role='alert'` oculto (`sr-only`), sin visual |
| **Clipboard/share** | NO existe | — | Sin `navigator.clipboard`, sin `navigator.share` |
| **Byline estructura** | Server Component puro | post-article.tsx línea 114–191 | Avatar + nombre/fecha a la izq, iconos gap-18 a la derecha |

---

## 7. Protocolo para implementar Share / Ellipsis (próxima feature)

### Decisiones de aceptación

1. **Si Share = copiar link:**
   - Crear `/src/lib/clipboard.ts` (sin deps)
   - Habilitar botón Share en post-article.tsx
   - Llamar `copyPostLinkToClipboard(postId, postSlug)` en onClick
   - Mostrar feedback via `role='alert'` o nuevo toast (TBD)

2. **Si Share = diálogo nativo (mobile):**
   - Usar `navigator.share()` (sin deps)
   - Fallback a clipboard en desktop

3. **Si Ellipsis = menú de opciones:**
   - Crear componente `PostArticleMenu` (cliente island)
   - Opciones: Copy link, Report, etc.

### Convención a seguir

- Mantener cero deps nuevas (si es posible)
- Usar patron `role='alert'` para notificaciones accesibles
- Documentar en `progress/impl_share_button.md` (o similar)
- E2E: verificar que copiar/compartir no rompe SSR
