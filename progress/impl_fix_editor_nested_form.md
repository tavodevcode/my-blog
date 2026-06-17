# Impl — Feature 50: `fix_editor_nested_form`

**Fix del error de hidratación `<form>` cannot be a descendant of `<form>` en `/write`.**
Regresión de la f47: la Editor Bar (con `<UserMenu>`, que monta `<form action={signOut}>`)
estaba dentro del `<form action={publishAction}>` del editor → HTML inválido →
Console Error de hidratación. Fix editor-local (opción (a) del explorer): sacar la
barra del form y asociar Publish/Save draft con el atributo nativo `form="write-form"`.

## Archivos modificados

| Archivo | Cambio |
|---|---|
| `src/components/ui/write-editor.tsx` | Reestructura del árbol: barra FUERA del form (ver abajo) |
| `src/components/ui/write-editor.test.tsx` | +2 tests RTL: botones asociados con `form=` fuera del form; Sign out NO anida |
| `src/components/ui/button.test.tsx` | +1 test: `Button` propaga `form`/`formAction` al `<button>` |
| `e2e/write.spec.ts` | Guard anti-regresión (console + pageerror) + test f50 dedicado |
| `feature_list.json` | feature 50 → `in_progress` (NO `done`) |

NO se tocó `user-menu.tsx` (intacto; TopNav/MobileNav siguen correctos: ahí el
UserMenu no vive dentro de ningún form). Sin cambios de modelo de datos ni server actions.

## Árbol JSX — antes / después

**Antes** (form padre envuelve todo, UserMenu anidado):

```
<form action={publishAction} className="flex min-h-dvh flex-col">   ← FORM PADRE
  <input hidden draftId/cover/topicIds … />
  <header>  Editor Bar
    … back/logo/DraftBadge …
    <Button type="submit" formAction={saveAction}>Save draft</Button>
    <Button type="submit">Publish</Button>
    <span><UserMenu …/></span>          ← UserMenu
        └─ <form action={signOut}>…</form>   ← FORM ANIDADO ❌
  </header>
  <div rule />
  <div> Editor Content + sidebar </div>
  <MobileEditorToolbar />
</form>
```

**Después** (raíz = `<div>`; barra fuera del form; el form envuelve solo inputs):

```
<div className="flex min-h-dvh flex-col">          ← RAÍZ (ya no es form)
  <header>  Editor Bar                              ← FUERA del form
    … back/logo/DraftBadge …
    <Button type="submit" form="write-form" formAction={saveAction}>Save draft</Button>
    <Button type="submit" form="write-form">Publish</Button>
    <span><UserMenu …/></span>                      ← UserMenu fuera del form
        └─ <form action={signOut}>…</form>          ← ya NO anida ✅ (sibling del form de publicar)
  </header>
  <div rule />
  <form id="write-form" action={publishAction} aria-label="Write a story"
        className="flex flex-1 flex-col">           ← FORM de publicar
    <input hidden draftId/cover/topicIds … />
    <div> Editor Content + sidebar (title, body, cover, visibility, publishAt) </div>
    <MobileEditorToolbar />
  </form>
</div>
```

- El layout no cambia: `flex min-h-dvh flex-col` pasó del `<form>` al `<div>` raíz; el
  `<form>` toma `flex flex-1 flex-col` para seguir ocupando el alto disponible bajo la
  barra (mismo resultado visual). Las clases de barra, contenido y sidebar son idénticas.
- El `aria-label="Write a story"` (que da el `role="form"` accesible que asertan los
  tests) y el `name` de todos los inputs (`draftId`, `cover`, `topicIds`, `title`,
  `body`, `visibility`, `publishAt`) siguen DENTRO del `<form id="write-form">` → el
  submit manda exactamente los mismos campos que antes.

## Cómo se asociaron Publish / Save draft

Viven en la barra (header), **fuera** del `<form>`, y se asocian con el atributo HTML
nativo `form="write-form"`:

- **Publish** (`<Button type="submit" form="write-form">`): dispara el `action` del
  form = `publishAction`.
- **Save draft** (`<Button type="submit" form="write-form" formAction={saveAction}>`):
  el `form=` lo asocia al form aunque esté fuera; el `formAction` sobrescribe el `action`
  por defecto, igual que antes.

## Confirmación: `Button` propaga `form` / `formAction`

`src/components/ui/button.tsx` hace `const { variant, className, href, children, ...rest } = props`
y renderiza `<button className={classes} {...rest}>` (línea ~78). `form` y `formAction`
no se desestructuran, así que caen en `...rest` y llegan al `<button>` nativo. El tipo
`ButtonAsButtonProps extends ButtonHTMLAttributes<HTMLButtonElement>` ya las admite
(typecheck verde). Test nuevo en `button.test.tsx` lo fija explícitamente:
`form="write-form"` y `formaction` presentes en el `<button>`.

## Confirmación: no quedan forms anidados

- Único `<form>` propio del editor: `<form id="write-form">` (línea 265). El de Sign out
  es del UserMenu y ahora es **sibling**, no descendiente.
- Grep de los hijos del form (`publish-date-picker`, `cover-image-picker`,
  `topic-tag-picker`, `editor-toolbar`, `mobile-editor-toolbar`, `markdown-content`):
  ninguno contiene `<form>` ni `action=`. Sus botones son `type="button"`.
- Verificado en runtime (ver guard e2e): con el árbol del fix, el selector
  `form[aria-label="Write a story"] form` tiene 0 coincidencias incluso con el UserMenu
  abierto (Sign out form montado).

## Guard E2E añadido (`e2e/write.spec.ts`)

El error de `<form>` anidado se emite como **Console Error** de hidratación de React
(no como `pageerror` lanzado), así que el guard escucha AMBOS:

```ts
const NESTED_FORM_PATTERN = /<form> cannot be a descendant of <form>|cannot be a descendant of <form>|hydrat/i
function collectHydrationErrors (page) {
  const errors = []
  page.on('console',  m => { if (m.type() === 'error' && NESTED_FORM_PATTERN.test(m.text())) errors.push(m.text()) })
  page.on('pageerror', e => { if (NESTED_FORM_PATTERN.test(e.message)) errors.push(e.message) })
  return errors
}
```

- Conectado al test de publicar real (`signin → /write → … → publish`): assert
  `hydrationErrors.toHaveLength(0)` al final → el flujo feliz se mantiene sin error.
- **Test dedicado f50** (`f50: /write no emite el Console Error de <form> anidado …`,
  desktop-1440; skip mobile porque el UserMenu del editor es solo-desktop): carga
  `/write`, abre el UserMenu (monta el `<form action={signOut}>`, la pieza que antes
  anidaba), verifica que `form[aria-label="Write a story"] form` = 0, alterna
  Write↔Preview, y assert sin errores de hidratación.
- Patrón del listener tomado del guard de `pageerror` de `view-transitions.spec.ts` (f29).

### El guard tiene dientes (verificado)

Reintroduje temporalmente la regresión (raíz = `<form action={publishAction}>` envolviendo
de nuevo la barra + el `<form id="write-form">` interior → forms anidados) y corrí
`playwright test e2e/write.spec.ts --project=desktop-1440 -g "f50"`: **falló** en
`expect(hydrationErrors).toHaveLength(0)`, capturando el error con el árbol
`<form className="flex min-h-dvh flex-col"> … <form id="write-form">` y el mensaje de
hydration mismatch. Restaurado el fix, vuelve a verde.

## Resultado de `./init.sh --full`

Verde de punta a punta (tras `pnpm db:reset` para estado determinista de la DB local —
los e2e previos de la suite publican posts reales y desvían los conteos del seed; las
únicas roturas de la primera corrida fueron asserts de conteo del seed por DB drift,
ajenas a esta feature y resueltas con el reset):

```
[OK] node / pnpm / node_modules
[OK] Sin lockfiles npm/yarn
[OK] Archivos base del arnés
[OK] feature_list.json válido (52 features, 1 in_progress)
[OK] Cero literales hex fuera de globals.css
[OK] pnpm lint limpio
[OK] Typecheck limpio
[OK] Tests unitarios verdes        — Test Files 131 passed (131) · Tests 777 passed (777)
[OK] Supabase local arriba
[OK] Tests de integración verdes   — 181 passed
[OK] Build de producción OK
[OK] E2E verdes                    — 120 passed, 32 skipped, 0 failed, 0 flaky
[OK] Entorno listo.
```

E2E del write spec (extracto): el test f50 corrió en desktop-1440 y pasó (3.1s); el flujo
de publicar real y el de Preview pasaron con el guard activo; las variantes mobile del
flujo con sidebar se saltan por diseño (frame P9L6xs).

## Fidelidad visual

Cambio puramente estructural del DOM (reorganización de contenedores): clases Tailwind,
tokens, tipografías, efecto crayon y composición de la Editor Bar / contenido / sidebar
**idénticos**; el único movimiento es de qué nodo es el contenedor flex raíz (`<div>` vs
`<form>`) y dónde abre el `<form>`. No hay cambio percibible en `/write` (Mkyd0/GwdzM /
mobile P9L6xs) en light ni dark. Por eso no se rehace captura contra Pencil: no hay
delta visual que comparar (los flujos f44 Write/Preview, f45 date picker, topic/cover
picker y f47 back-to-dashboard quedan intactos y verificados por los 26 tests RTL del
editor + los e2e). Cero hex fuera de globals.css (check de init.sh verde).

## Estado

Feature 50 queda en `in_progress` (NO marcada `done`, a la espera del reviewer).
