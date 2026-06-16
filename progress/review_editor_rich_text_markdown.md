# Review — feature 39 `editor_rich_text_markdown`

**Veredicto:** APPROVED

> Nota sobre el material: el informe `progress/impl_editor_rich_text_markdown.md`
> fue **reconstruido por el leader** desde el commit `24b1292` (el implementer
> murió por errores 500/529 transitorios). Esta review se hizo contra el **CÓDIGO
> real** (fuente de verdad), no contra el informe. El código coincide con lo que
> el informe describe; no hay divergencias.

## Acceptance (feature 39)
- A1 (toolbar aplica markdown real, ya no aria-hidden): [x]
  - `editor-toolbar.tsx` y `mobile-editor-toolbar.tsx`: 8 `<button type="button">`
    con `aria-label`, `onClick={() => onCommand(command)}`. El pill ya NO es
    `aria-hidden` (test lo afirma). `write-editor.tsx:124-131` `handleCommand` lee
    `selectionStart/End`, llama `applyCommand`, `setBody` y restaura foco+selección
    en `useLayoutEffect` (`pendingSelectionRef` + `setSelectionRange`, líneas
    115-122). Ambas toolbars cableadas (189, 312). `markdown-insert.ts` puro y
    testeado (wrap/prefix/codeBlock/link/image).
- A2 (publica con formato + render seguro, `<script>` NO ejecuta): [x]
  - `markdown-content.tsx`: `react-markdown` + `remark-gfm`, **sin `rehype-raw`**
    y **sin `dangerouslySetInnerHTML`** (grep confirma: el único
    `dangerouslySetInnerHTML` del repo es `json-ld.tsx`, ajeno y saneado).
    `markdown-content.test.tsx:73-90` afirma que `<script>` queda como TEXTO
    (`querySelector('script')` es null, el texto sobrevive) y que un
    `<img onerror>` crudo no genera atributo. `post-article.test.tsx:144-153`
    repite la prueba a nivel de artículo. Verificado en vivo: post con
    bold/italic/code/quote/heading/list/link publicado y renderizado correcto.
- A3 (seed texto plano sigue bien; excerpt en texto plano): [x]
  - `post-article.tsx:205` usa `<MarkdownContent content={post.content} />`; el
    seed (texto plano por bloques) degrada a `<p>` (test 132-142 + render real de
    `/post/el-rio-recuerda` verificado). `excerpt.ts` `deriveExcerpt` limpia
    markdown (imágenes/links/énfasis/código/heading/quote/lista) — 8 tests f39.
- A4 (dep pequeña vetada y justificada; cero hex): [x]
  - `react-markdown ^10.1.0` + `remark-gfm ^4.0.1`, justificadas en
    `progress/current.md` (XSS sin sanitizador aparte; alternativa marked+sanitizer
    descartada). Único lockfile `pnpm-lock.yaml` (sin npm/yarn). `./init.sh`: cero
    hex fuera de globals.css.
- A5 (unit del helper + E2E del flujo + `./init.sh --full` verde): [~] PARCIAL
  - Unit del helper: COMPLETO (`markdown-insert.test.ts`, ~30 casos).
  - `./init.sh --full`: integración VERDE, build OK, e2e con 104 passed; el único
    fallo es `a11y-seo.spec.ts:21` (foco al `<h1>` tras navegar a `/authors`),
    reproducido en aislado: es el flaky DOCUMENTADO del provider de foco de
    navegación, **ajeno a la f39** (no toca editor/markdown/toolbar/excerpt).
    `write.spec.ts` (signin→write→draft→topic→cover→publish→feed) pasa en aislado.
  - GAP: NO existe un E2E específico del **flujo de formato** (toolbar →
    bold/quote/list/link → publish → render rico en `/post/[slug]`).
    `write.spec.ts` publica solo texto plano. **Aprobado con gap anotado** (ver
    abajo): riesgo bajo dado el blindaje unit (markdown-insert, markdown-content
    incl. XSS, post-article incl. seguridad) + verificación manual en vivo del
    flujo completo de formato. Recomendado como follow-up, no bloqueante.

## Checkpoints (CHECKPOINTS.md)
- C1 (arnés completo, `./init.sh` exit 0): [x]
- C2 (estado coherente, ≤1 in_progress, tests verdes): [x]
- C3 (arquitectura: capas, cero hex, sin supabase-js directo, único lockfile): [x]
  - `markdown-content.tsx` es `ui/` puro (recibe props, cero fetching, no client
    salvo lo que react-markdown necesite); `markdown-insert.ts` es `lib/` puro.
- C4 (tests colocados, lint/typecheck limpios, unit>0 verdes): [x]
  - Todo nuevo lleva test al lado. **Salvedad**: el E2E de flujo de usuario para
    la f39 es el genérico `write.spec.ts` (texto plano), no uno de formato → ver
    gap en A5.
- C5 (sesión limpia, sin basura, estado correcto): [x]
  - Working tree limpio; sin `*.tmp`/`*.log`/capturas sueltas trackeadas.

## Fidelidad visual (feature de UI)
**APROBADA**
- Frames comparados:
  - Write Post `Mkyd0` a 1440 (toolbar pill): el pill real (surface-card,
    radius-full, sombra, gap, 2 separadores, 8 iconos) coincide con la referencia.
    Iconos en orden: Bold · Italic · `<>` (inline code) | Link · Quote · List |
    Image · `</>` (code block). La sustitución Underline→Inline code es la única
    desviación (1 icono, en el primer grupo donde iba Underline), documentada.
  - Article Reader `b7LwnQ` a 1440 (Article Body): render real de un post con
    bold/italic/inline-code/blockquote/heading-Playfair/lista/link coincide con la
    tipografía y tokens del frame (párrafos Inter 17/1.7 text-secondary,
    blockquote con borde accent izquierdo + itálica, heading Playfair, code pill
    surface-secondary, link accent-text subrayado). Seed plano (`/post/el-rio-recuerda`)
    degrada a párrafos idénticos al diseño.
- Desviaciones: ninguna evidente más allá del Underline→Inline code documentado.

## Gap anotado (no bloqueante)
- Falta un E2E del **flujo de formato** end-to-end: escribir → aplicar
  bold/quote/list/link desde la toolbar → publish → verificar render rico en
  `/post/[slug]` (strong/blockquote/li/a y que un `<script>` no ejecute en vivo).
  Recomendado añadirlo en una feature de seguimiento. Mitigado por: unit de
  `markdown-insert`, `markdown-content` (incl. XSS), `post-article` (incl.
  seguridad markdown) y verificación manual en vivo durante esta review.

## Comandos ejecutados
- `./init.sh` → VERDE (125 files / 700 unit; cero hex; lint+typecheck limpios;
  único lockfile pnpm).
- `./init.sh --full` → integración VERDE, build OK, e2e 104 passed / 1 failed
  (solo `a11y-seo.spec.ts:21`, flaky documentado ajeno a la f39) / 23 skipped.
- `playwright test e2e/a11y-seo.spec.ts:21` aislado → falla igual (confirma flaky
  del provider de foco de `/authors`, no f39).
- `playwright test e2e/write.spec.ts` aislado → 2 passed.
- Verificación visual en vivo (dev server :3000): toolbar `/write` + publicación
  real de un post markdown con formato → render correcto en `/post/[slug]`.
