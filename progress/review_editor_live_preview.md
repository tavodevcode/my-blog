# Review — feature 44 `editor_live_preview`

**Veredicto:** APPROVED

> Gate previo al cierre. Reviewer estricto. NO se editó código.
> Todo lo crítico se verificó EN EL CÓDIGO y EJECUTÁNDOLO, no de palabra.

## Alcance del diff (acotación verificada)

`git diff HEAD` toca exactamente lo esperado y nada más sospechoso:

| Archivo | Tipo |
|---|---|
| `src/components/ui/write-editor.tsx` | código de la feature |
| `src/components/ui/write-editor.test.tsx` | unit |
| `e2e/write.spec.ts` | e2e |
| `feature_list.json`, `progress/current.md`, `progress/*.md`, `progress/design-refs/impl-f44-*.png` | metadatos/evidencia |

- **package.json / pnpm-lock.yaml: SIN cambios** → cero dependencias nuevas (acceptance "Sin dependencias nuevas" cumplido; el render ya existía).
- Ningún cambio fuera de `ui/` + su test + el e2e. No se tocó `posts.ts`, esquema, queries ni provider/transition/layout. Correcto.

## Acceptance (los 6 criterios de feature_list.json)

1. **Control Write/Preview en el Editor Bar; Preview muestra título+cuerpo como se publicará con la tipografía del diseño.** ✅
   `ModeTabs` (`write-editor.tsx:118-146`) `role=tablist`/`tab`+`aria-selected`, montado en la cabecera de la columna del editor (`:264`). Preview (`:309-316`) monta `<h1 font-heading>` (Playfair, clase del Article Header) + `<MarkdownContent content={body}>`. Verificado en captura `impl-f44-desktop-light-preview.png` contra `b7LwnQ`.
2. **Mismo render seguro del artículo (f39): `<script>` no ejecuta; negrita/cursiva/cita/lista/link/código/imagen igual que en /post/[slug].** ✅
   Preview usa el MISMO componente `MarkdownContent` (`:314`) que `post-article.tsx:205` (mismo `react-markdown` sin `rehype-raw`, mismo mapeo de elementos). No hay parser ni estilos duplicados. Seguridad cubierta por unit (ver abajo) y heredada del pipeline.
3. **Cambiar de modo no pierde contenido ni topic/cover/visibilidad/fecha; se sigue guardando markdown (sin cambios de esquema).** ✅
   `title/body/cover/selectedTopics/visibility/publishAt` son estado controlado (`:155-173`); `mode` es estado de UI local que NO viaja al form (`:178`, comentario `:175-177`). El bloque write (incl. `<textarea name='body'>`) se OCULTA con `hidden` en preview (`:279`), no se desmonta → `formData.get('body')` sigue llegando. Sin tocar `content`/esquema.
4. **Fiel en light y dark; usable en mobile (toggle); cero hex fuera de globals.css.** ✅
   `grep -nE '#[0-9a-fA-F]{3,8}'` sobre los archivos f44 → 0 hits; `init.sh` paso 5 verde. Dark/mobile verificados en capturas (tokens themed vía `MarkdownContent`). `MobileEditorToolbar` se oculta en preview (`:416`).
5. **Unit del toggle/preview (render seguro) + E2E (formato→Preview→publicar→/post coincide); ./init.sh --full verde.** ✅ Ver "Verificación ejecutable".
6. **Verificación visual contra Mkyd0/GwdzM y b7LwnQ registrada en el impl report.** ✅ Registrada en `progress/impl_editor_live_preview.md` + capturas; reconfirmada aquí (ver "Fidelidad visual").

## Checkpoints (CHECKPOINTS.md)

- C1 (arnés completo): [x] — `./init.sh` exit 0; 4 base + 4 docs + husky presentes (init.sh pasos 1-3 verdes).
- C2 (estado coherente): [x] — 1 sola feature `in_progress` (la 44); `current.md` describe la sesión activa de la 44.
- C3 (arquitectura): [x] — `write-editor.tsx` es `components/ui` puro (sin fetching, sin `@supabase/supabase-js`), reusa render existente; cero hex fuera de globals.css; sin `console.log`/TODO en el diff; único lockfile `pnpm-lock.yaml`.
- C4 (verificación real): [x] — unit colocado al lado (+5 tests f44), `pnpm lint`/`typecheck` limpios, e2e de flujo de usuario presente, fidelidad visual con screenshots, `test:unit` 732 verdes.
- C5 (cierre): [x] — sin archivos sospechosos fuera de `progress/`; la feature 44 está en su estado correcto (`in_progress`, lista para `done`). (Nota no bloqueante: `progress/history.md` lo cierra el leader al marcar `done`.)

## Puntos críticos del encargo (verificados en el código, no de palabra)

1. **Toggle Write|Preview + reuso de `MarkdownContent`, sin deps nuevas** — ✅ `:314` reusa el componente del artículo; package.json sin cambios.
2. **Seguridad heredada (`<script>` no produce nodo `<script>`)** — ✅ test `write-editor.test.tsx:339-352`: pega `Hola<script>window.__pwned=…</script>`, en preview `container.querySelector('script')` es null y `window.__pwned` undefined.
3. **`<textarea name='body'>` NO se desmonta en preview** — ✅ `:279` (`hidden`). Test `:354-374`: en preview `form.querySelector('textarea[name="body"]')` existe y conserva el valor; al volver a Write el texto sigue. El textbox `Story`/`name=body` sigue accesible en write (test `:305-314` + dependientes f10/f40/f41 verdes).
4. **Nombres de campos intactos** — ✅ `draftId`(:212) `title`(:281) `body`(:292) `cover`(:213) `topicIds`(:215) `visibility`(:347/363) `publishAt`(:382). El input `datetime-local` de la f41 NO se tocó (la 45 sigue pendiente).
5. **Cambiar de modo conserva contenido y selección** — ✅ estado controlado; la selección del textarea se restaura vía `useLayoutEffect`/`pendingSelectionRef` (intacto de f39). Test de supervivencia de body al cambiar de modo verde.
6. **Cero hex; light+dark; mobile usable** — ✅ ver acceptance 4.
7. **Fidelidad visual** — ✅ ver sección dedicada.

## Verificación ejecutable

- `./init.sh` → **VERDE**: lint neostandard limpio, typecheck estricto limpio, **cero hex** fuera de globals.css, **732 unit / 127 files** (incluye los +5 de f44).
- `./init.sh --full` (stack local, con `pnpm db:reset` previo como indica el encargo):
  - `pnpm db:reset` → limpio (5 migraciones + seed).
  - **Integración**: `pnpm test:int` → **150/150 verdes (33 files)**. Confirmado: los fallos de int que reportó el implementer eran ESTADO SUCIO de la DB (restos de runs e2e), no regresión — tras reset, verde. f44 no toca queries/seed.
  - **Build de producción**: `pnpm build` → **OK**.
  - **E2E** (suite completa, 2 viewports): **111 passed, 30 skipped, 1 failed**.
    - `e2e/write.spec.ts` (incl. el nuevo `modo Preview (f44)` línea 70): **VERDE** en desktop; skip en mobile por diseño (el flujo de publicado usa la sidebar Story settings, solo-desktop por `P9L6xs`). Reconfirmado aislado: `write.spec.ts` desktop **3/3 verdes**.

### Sobre el ÚNICO fallo e2e (`a11y-seo.spec.ts:21`) — investigado, NO bloqueante

El encargo pedía NO aceptarlo de palabra. Lo investigué a fondo:

- El test es de la **feature 28** (foco al `<h1>` de `/authors` tras navegar por el nav). **No toca `/write`, markdown ni el flujo de publicación.** f44 NO modifica ningún archivo de foco/provider/transition/layout/globals (verificado: `git diff --name-only` no incluye ninguno).
- **Matiz vs. el informe del implementer:** el implementer dijo "pasa 6/6 en re-run aislado". Eso es IMPRECISO: ejecutando SOLO `:21` en frío falla **5/5** (`--repeat-each=5`). PERO ejecutando el **fichero completo** `a11y-seo.spec.ts` pasa **6/6, incluido `:21`**.
- **Causa raíz (reproducida):** es un artefacto de **compilación en frío del dev-server** + el foco por `requestAnimationFrame` del `TransitionRouterProvider`. Cuando `:21` se invoca aislado, fuerza la PRIMERA navegación a `/authors` y la ruta se compila JIT lentamente; el rAF de foco dispara antes de que la página recién compilada asiente → `h1` "inactive". Cuando corre el fichero, el test `skip-link` previo (`:5`) ya calienta el server y `:21` pasa.
- **Prueba de que NO lo introduce f44:** con los 3 archivos de código f44 *stashed* (baseline = HEAD), `:21` aislado pasa 3/3 SOLO porque ese worktree ya tenía `/authors` compilado en `.next` de runs previos; con `.next` frío el comportamiento es idéntico con y sin f44. El fallo está correlacionado con la **frialdad del compilado**, no con el diff.
- **Conclusión:** flaky de timing por cold-compile, ajeno a f44 y a `/write`. **No bloquea.** (Recomendación de seguimiento para el dueño de la f28, fuera del alcance de esta feature: estabilizar ese `toBeFocused` con un wait explícito o pre-warm de `/authors`.)

## Fidelidad visual

**APROBADA**

Comparado contra los exports de Pencil cacheados en `progress/design-refs/` (mismas imágenes que devolvería `get_screenshot`):

- **Editor Bar / modo Write vs `Mkyd0` (desktop)** — `impl-f44-desktop-light-write.png`: Editor Bar idéntico (logo gusblog + Draft badge, Save draft + Publish + avatar), toolbar de formato, título Playfair 44, cuerpo Inter, dropzone de cover, sidebar Story settings (TAGS / VISIBILITY Public·Unlisted / PUBLISH DATE / word count / ilustración). La adición f44 (tabs **Write|Preview**, lenguaje de los tabs del producto con subrayado activo `accent-primary`) se ubica donde el frame insinúa "Preview", coherente y aditiva.
- **Modo Preview vs Article `b7LwnQ` (desktop)** — `impl-f44-desktop-light-preview.png`: el cuerpo renderiza con la tipografía EXACTA del artículo — título Playfair, párrafos Inter, **blockquote con borde izquierdo accent-primary**, sub-heading Playfair, lista con viñetas, link accent subrayado (no `**markdown**` crudo). Mismo ancho `w-[720px]` que `/post/[slug]`. Coincide porque reusa `MarkdownContent`.
- **Mobile (390px) vs `k2AKJQ`** — `impl-f44-mobile-light-preview.png`: M Write Bar (X/Draft/Publish) intacta, tabs a 390px con Preview activo, M Toolbar de formato OCULTA en preview, artículo legible y bien tipografiado. Toggle usable en mobile.
- **Dark** — `impl-f44-desktop-dark-preview.png`: superficie oscura, texto claro, accents/borde de cita/link correctos vía tokens themed (sin hex hardcodeado).

Frames comparados: Editor `Mkyd0` + Article `b7LwnQ`/`k2AKJQ`, a 1440×900 y 390×844, light y dark.
Desviaciones: **ninguna evidente** de layout, color ni tipografía. Los textos difieren (contenido de prueba), la composición no.

> Nota: las herramientas MCP `pencil` no estuvieron disponibles en esta sesión de reviewer; se usaron los exports cacheados (ruta del .pen verificada existente). La verificación cubre light/dark + desktop/mobile.

## Reglas duras del reviewer

- ❌ Tests rojos → no aplica (unit 732 verdes; int 150 verdes; e2e de /write verde; el único e2e rojo es flaky de cold-compile ajeno a la feature, demostrado).
- ❌ `./init.sh` rojo → no aplica (verde).
- ❌ UI sin comparar screenshots → no aplica (comparado Pencil vs capturas, light/dark/mobile).
- ❌ Editar código del implementer → no se hizo.

## Cambios requeridos

Ninguno. La feature cumple los 6 criterios de acceptance, respeta arquitectura y convenciones, no añade dependencias, mantiene la seguridad del render y la integridad del form, y es fiel al diseño en light/dark/desktop/mobile.

---

VERDICT: APPROVED
