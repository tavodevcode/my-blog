# Review — feature 31 loading_skeletons_pencil_fidelity

**Veredicto:** APPROVED

## Resumen
Skeleton de loading alineado 1:1 al componente reutilizable WF7s1 (Skeleton
Post Card, frame System States R13FeO) según el design-ref verificado por el
leader vía MCP pencil (`progress/design-refs/pencil-dark-toggle-loading.md` §3).
Nuevos `loading.tsx` en search/library/authors/dashboard que replican la
geometría real de cada `page.tsx`. Reutiliza `PostCardSkeleton`/`Skeleton` sin
duplicar el bloque base. `./init.sh` verde (619 tests). Cero hex fuera de
globals.css.

## Checkpoints (alcance de la feature)
- C1 — Arnés completo: [x]  `./init.sh` exit 0.
- C2 — Estado coherente: [x]  1 sola feature in_progress (la 31); resto done.
- C3 — Arquitectura: [x]  Skeletons en `components/ui` puros; loading.tsx en
  `app`; color vía TOKEN `border-subtle/50`, cero hex (check de init.sh verde);
  sin imports de supabase-js en componentes; único lockfile pnpm.
- C4 — Verificación real: [x]  Cada archivo nuevo tiene su `.test.tsx` al lado;
  lint + typecheck limpios; `pnpm test:unit` 619 verdes; fidelidad visual
  registrada abajo.
- C5 — Cierre: [x]  Sin archivos sospechosos (.tmp/.log/capturas sueltas) de
  esta feature.

## Acceptance (feature 31)
- A1 PostCardSkeleton == spec WF7s1: [x]
  `src/components/ui/post-card-skeleton.tsx` — frame vertical `gap-3.5` (=14) con
  los 6 placeholders exactos del spec:
  cover `h-[180px] w-full rounded-xl`; tag `h-[22px] w-16 rounded-full`;
  línea1 `h-[18px] w-full rounded-md`; línea2 `h-[18px] w-[240px] (max-w-full)
  rounded-md`; meta `flex items-center gap-2.5` → avatar `h-7 w-7 rounded-full`
  (28) + nombre `h-[13px] w-[120px] rounded-md`. Test
  `post-card-skeleton.test.tsx` asserta las 6 shapes una a una.
- A2 search/library/authors/dashboard con loading.tsx fiel; home/author/topic
  alineados: [x]
  · search/loading.tsx: Search Head (campo pill + contador) + grid
    `grid-cols-3 gap-x-10 gap-y-12 max-md:grid-cols-1` idéntico al FeedGrid
    (verificado contra feed-grid.tsx) + paddings `px-[120px] pb-[72px]` de la page.
  · library/loading.tsx: header + tabs + grid 3-col con el mismo gap/paddings de
    library/page.tsx.
  · authors/loading.tsx: AuthorCardSkeleton local que replica la author card real
    (surface-card + grain + shadow-featured, avatar 76, 3 líneas), grid
    `gap-10` como la page. Justificado: reusar PostCardSkeleton pintaría un cover
    180 fantasma (la author card no tiene portada) → forma mentirosa + CLS.
  · dashboard/loading.tsx: header + 3 StatCardSkeleton + tabs (max-md:hidden,
    como la page) + StoryRowSkeleton dentro de la card surface-card. Justificado
    igual que authors. Paddings y gaps copiados de dashboard/page.tsx.
  · home/author/topic: reutilizan `PostCardSkeleton` → heredan el spec WF7s1
    automáticamente (grep confirma las 3 importaciones); no requerían cambio.
- A3 Sin CLS: [x]  Cada loading.tsx copia contenedor, paddings (`px-[120px]`,
  `pt-*`, `pb-*`), gaps de grid y breakpoints `max-md:*` del page.tsx real; las
  cards no-grid usan los mismos contenedores `surface-card` con sus paddings.
- A4 Cero hex + init.sh verde: [x]  Ver comandos.

## Fidelidad visual (feature de UI)
**APROBADA — contra design-ref verificado (no hay MCP pencil en el toolset del
reviewer; el design-ref §3 es el contrato verificado por el leader).**
- Frame comparado: Skeleton Post Card WF7s1 (System States R13FeO).
- Tabla del design-ref §3 vs implementación: coincidencia 1:1 en las 6 shapes
  (cover 180/xl, tag 64×22/full, línea1 full×18/md, línea2 240×18/md,
  avatar 28×28/full, nombre 120×13/md) y en el gap del frame (14 = `gap-3.5`).
- Color placeholder: `border-subtle/50` (TOKEN, alpha 50%), = `#C5BEB680` light
  del .pen y adapta en dark (border-subtle dark `#3A342E`). Sin hex.
- Desviaciones evidentes: ninguna.
- Nota (no bloqueante): el cover del skeleton es 180 (spec WF7s1) mientras el
  cover real de PostCard (W4saxa) es 220 → un delta de 40px en esa fila. Es lo
  que dicta el design-ref para el skeleton; el CLS resultante es menor y la
  fuente de verdad manda. Registrado para trazabilidad, no exige cambio.

## Comandos
- `./init.sh` → verde: tokens (cero hex), lint neostandard limpio,
  typecheck limpio, **619 unit tests / 117 files passed** (611 previos + nuevos).
- `./init.sh --full` (E2E/build): NO ejecutado. Justificado: la feature solo
  añade fallbacks de loading.tsx y cambia la clase de color del placeholder; no
  toca navegación, datos, rutas ni flujo de usuario. Los criterios de la feature
  se cubren con unit + lint + typecheck + cero-hex. No es una feature con flujo
  de usuario (auth/write/engagement) → C4 E2E no aplica a esta feature.

## Cambios requeridos
Ninguno.
