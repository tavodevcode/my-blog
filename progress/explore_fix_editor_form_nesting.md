# Explore: fix nested `<form>` en /write (hydration error)

## Bug
Next.js: "In HTML, `<form>` cannot be a descendant of `<form>`. This will cause a
hydration error." Ocurre en `/write`. La **f47** reemplazó el avatar decorativo
del Editor Bar por `<UserMenu>` (que contiene su propio `<form action={signOut}>`),
y ese UserMenu quedó **dentro** del `<form action={publishAction}>` del editor.
HTML inválido → mismatch de hidratación.

---

## 1. Estructura del anidamiento confirmada (`write-editor.tsx`)

El `<form action={publishAction}>` abre en **`write-editor.tsx:196`** y envuelve
TODO el editor (header/Editor Bar + contenido + sidebar + toolbar mobile). El
`<UserMenu>` vive en la Editor Bar, dentro de ese form, en **`write-editor.tsx:250`**.

Árbol JSX relevante (form padre → ... → UserMenu → form anidado):

```
<form action={publishAction} ...>                       // :196  ← FORM PADRE
  <input type='hidden' name='draftId' .../>             // :197
  <input type='hidden' name='cover' .../>               // :198
  {selectedTopics.map(... name='topicIds' ...)}         // :199-201
  <header ...>                                           // :212  Editor Bar
    <div> ...back/logo/DraftBadge... </div>              // :213-235
    <div className='flex items-center gap-3.5'>          // :236
      <Button type='submit' formAction={saveAction}>Save draft</Button>  // :237-245
      <Button type='submit'>Publish</Button>             // :246-248
      <span className='flex max-md:hidden'>              // :249
        <UserMenu name=... avatarUrl=... />              // :250  ← UserMenu (f47)
          └─ <form action={signOut}>                     // user-menu.tsx:102 ← FORM ANIDADO
               <button type='submit'>Sign out</button>   // user-menu.tsx:103-109
             </form>
      </span>
    </div>
  </header>
  <div aria-hidden .../>                                 // :254 rule
  <div ...>  Editor Content (cols + sidebar) </div>      // :259-402
  {!isPreview && <MobileEditorToolbar .../>}             // :406
</form>                                                  // :407
```

El UserMenu solo renderiza el `<form action={signOut}>` cuando `open === true`
(el dropdown está abierto, `user-menu.tsx:72`). Pero React lo hidrata igual y el
warning de validación de anidamiento salta por el árbol declarado, no por el
estado de apertura.

## 2. El form anidado es el Sign out del UserMenu (compartido)

`user-menu.tsx:102-110`:

```jsx
<form action={signOut}>
  <button type='submit' role='menuitem' className='...'>
    Sign out
  </button>
</form>
```

Confirmado: `signOut` es la Server Action importada en `user-menu.tsx:6`
(`@/lib/actions/auth`). Ese es exactamente el `<form>` que queda anidado dentro
del `<form action={publishAction}>` del editor.

## 3. TopNav y MobileNav: UserMenu NO está dentro de ningún form

- **TopNav** (`top-nav.tsx:134`): `<UserMenu>` vive dentro de un `<div className='flex items-center gap-4'>` que cuelga del `<nav>`. No hay `<form>` en TopNav (grep de `<form`/`action=` vacío).
- **MobileNav** (`mobile-nav.tsx:165`): `<UserMenu size={30}>` dentro de un `<div className='flex items-center gap-3.5'>` que cuelga del `<nav>`. Tampoco hay `<form>`.

→ El bug es **exclusivo del editor**. El fix debe ser **editor-local**: NO tocar
`UserMenu` (componente compartido por las dos navs) ni su `<form action={signOut}>`.

## 4. Fix recomendado: opción (a) — sacar el form padre de la Editor Bar

**Recomendación: (a).** El `<form action={publishAction}>` no necesita envolver la
Editor Bar. Lo único de la barra que toca al form es el `<Button type='submit'>`
(Publish, :246-248) y el `<Button formAction={saveAction}>` (Save draft, :237-245).
Esos botones pueden seguir enviando el form aunque estén **fuera** de él, usando el
atributo HTML `form="<id>"` (associated form), que React/Next soportan. Así el
UserMenu deja de estar dentro del form padre y el HTML queda válido, sin tocar el
componente compartido.

### Punto de integración exacto (qué mover / qué cambiar)

El layout actual es `<form>` → `<header>` (barra) → `<div>` (contenido). El form
es además quien aporta `flex min-h-dvh flex-col`. La reestructuración mínima:

1. **Mover el `<form>` para que envuelva SOLO el contenido del editor, no la
   barra.** El contenedor raíz pasa a ser un `<div className='flex min-h-dvh flex-col'>`
   (las clases que hoy lleva el form en :196); dentro van, en orden: el `<header>`
   Editor Bar (con sus botones y el UserMenu), el rule (:254) y luego el `<form>`.
   - Darle un id al form, p. ej. `<form id='write-form' action={publishAction}>`.
   - Dentro del form quedan: los 3 hidden (`draftId` :197, `cover` :198,
     `topicIds` :199-201), el Editor Content (:259-402, con el textarea `title`,
     el textarea `body`, CoverImagePicker, y la sidebar con `visibility` y el
     `PublishDatePicker name="publishAt"`) y la `MobileEditorToolbar` (:406, no
     aporta inputs pero es inocuo).

2. **Los dos botones de la barra (Save draft, Publish) salen del form** (se quedan
   en el `<header>`) y se les añade `form='write-form'`:
   - `Publish` (:246-248): `<Button type='submit' form='write-form' ...>` →
     dispara `publishAction` (el `action` del form).
   - `Save draft` (:237-245): ya usa `formAction={saveAction}`; añadirle
     `form='write-form'` para que, estando fuera, siga asociado al form y su
     `formAction` sobrescriba el `action` por defecto.
   - **Verificar** que `Button` (`@/components/ui/button`) propaga props nativas
     (`form`, `formAction`) al `<button>` subyacente. Por cómo ya usa `formAction`
     hoy, es casi seguro que sí (spread de props), pero es el único punto a confirmar
     al implementar.

3. **UserMenu (:250) se queda en el `<header>`, ahora fuera del form** → su
   `<form action={signOut}>` ya no anida. Cero cambios en `user-menu.tsx`.

Con esto: **Publish** y **Save draft** siguen enviando todos los campos
(`draftId`, `cover`, `topicIds`, `title`, `body`, `visibility`, `publishAt`)
porque todos esos inputs siguen DENTRO del `<form id='write-form'>`; **Sign out**
sigue funcionando con su propio form; y el HTML deja de tener forms anidados.

### Por qué NO la opción (b)
(b) = que el Sign out no use `<form>` cuando está dentro de otro form. Implica
condicionar `UserMenu` (vía prop tipo `insideForm`) o cambiar cómo invoca la
Server Action. Es más invasivo sobre un componente **compartido** por TopNav y
MobileNav, añade una rama de comportamiento y un riesgo de regresión en navs que
hoy funcionan. (a) es más limpio y mantiene `UserMenu` intacto.

## 5. ¿Otros forms internos que puedan anidarse?

Revisados los hijos del editor que están dentro del `<form action={publishAction}>`:

- `PublishDatePicker` (f45, `publish-date-picker.tsx`) — **NO** tiene `<form>`
  (grep vacío). Emite un hidden `name="publishAt"`; el trigger es un `<button type='button'>` con popover. Sin anidamiento.
- `CoverImagePicker` (`cover-image-picker.tsx`) — **NO** tiene `<form>` (grep vacío).
- `TopicTagPicker` (`topic-tag-picker.tsx`) — **NO** tiene `<form>` (grep vacío).
- `EditorToolbar` / `MobileEditorToolbar` — **NO** tienen `<form>` (grep vacío);
  son botones `type='button'`.

→ El **único** form anidado es el `<form action={signOut}>` de `UserMenu`. Tras
aplicar (a), no queda ningún otro anidamiento. (Nota menor: tras la reestructura,
asegurarse de que esos botones de picker dentro del form lleven `type='button'`
para no disparar submit accidental — ya lo hacen hoy; el cambio de (a) no lo altera.)
