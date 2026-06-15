# Design Map — my-blog.ui.lib.pen → código

> Fuente de verdad de la UI: `my-blog.ui.lib.pen`. **Solo se lee vía MCP
> `pencil`** (`batch_get`, `get_screenshot`, `get_variables`,
> `snapshot_layout`). Nunca con Read/Grep/cat — el archivo está cifrado.
>
> Todos los nodeIds de esta tabla fueron verificados contra el archivo real
> el 2026-06-10. Si Pencil reorganiza el archivo, re-verificar con
> `batch_get` antes de confiar en esta tabla.

## Tokens (16, exactos — verificados con `get_variables`)

| Token | Tipo | Valor |
|---|---|---|
| `accent-primary` | color | `#D4916E` |
| `accent-secondary` | color | `#C4CFDE` |
| `surface-primary` | color | `#F3EBE2` |
| `surface-card` | color | `#FBF6EF` |
| `surface-secondary` | color | `#C5BEB6` |
| `text-primary` | color | `#1A1A1A` |
| `text-secondary` | color | `#3D3D3D` |
| `text-muted` | color | `#6B6B6B` |
| `border-subtle` | color | `#C5BEB6` |
| `radius-md` | number | `6` |
| `radius-lg` | number | `8` |
| `radius-xl` | number | `12` |
| `radius-full` | number | `9999` |
| `font-heading` | string | `Playfair Display` |
| `font-body` | string | `Inter` |
| `font-caption` | string | `Geist` |

**Efecto crayon** (botones): sombra outer `#5B463652` offset (2,3) + stroke
`$text-primary` con `strokeAlignment: inner` + `radius-full`.

**Eje de tema `mode: [light, dark]`** (feature 30, `get_variables`): los 9 tokens
de color de arriba son los valores LIGHT; el `.pen` define también su variante
DARK (paleta oficial registrada en `progress/design-refs/pencil-dark-toggle-loading.md`
y aplicada en `globals.css` por `data-theme`). La f30 añade además el token
`surface-input` (light `#FFFFFF` / dark `#2C2723`) para el fondo de los campos de
formulario. El theme toggle es el componente `ViYCa` (switch píldora 62×30).

## Componentes reutilizables (frame Components `gd7Nc`)

| Componente | nodeId | Notas |
|---|---|---|
| Button Primary | `EyXGJ` | fill `$accent-primary`, crayon, padding 12/24 |
| Button Secondary | `jMLFa` | fill `$surface-card`, crayon, padding 12/24 |
| Tag Pill | `n2Hj0` | fill `$accent-secondary`, radius-full, padding 5/14 |
| Avatar | `fT0hS` | ellipse 36×36, fill imagen |
| Nav Link | `Kfqg1` | Inter 15, `$text-secondary` |
| Post Card | `W4saxa` | vertical, width 380, gap 16 |
| Top Nav | `wcsxw` | width 1440, padding 20/64, space-between |
| Paper Texture Swatch | `TaE0U` | `images/paper-grain.png`, blendMode multiply |

## Pantallas desktop (1440px)

| Frame | nodeId | Ruta | Feature |
|---|---|---|---|
| Home Feed | `ogQAa` | `/` | 6 |
| Article Reader | `b7LwnQ` | `/post/[slug]` | 7 |
| Write Post | `Mkyd0` | `/write` | 10 |
| Author Profile | `n48PY` | `/author/[username]` | 12 |
| Sign In | `WLzu1` | `/signin` | 8 |
| Create Account | `c5vZ7X` | `/signup` | 8 |
| Reset Password | `BBocL` | `/reset-password` | 9 |
| Check Your Email | `c7b1zI` | `/check-email` | 9 |
| New Password | `r4RbTx` | `/new-password` | 9 |
| Topic Page | `G1iXn` | `/topic/[slug]` | 13 |
| Authors Directory | `J27HlC` | `/authors` | 15 |
| About Page | `m30S7a` | `/about` | 16 |
| Search Results | `LA8cn` | `/search?q=` | 14 |
| Search Empty State | `FKUgJ` | `/search?q=` (sin resultados) | 14 |
| Your Library | `N5LvLh` | `/library` | 17 |
| Writer Dashboard | `Vspox` | `/dashboard` | 18 |
| Settings | `VgRWr` | `/settings` | 19 |
| 404 Not Found | `iDUxR` | `not-found.tsx` | 20 |
| System States | `R13FeO` | loading/error/empty globales | 20 |

## Componentes mobile (frame Mobile Components `GjCKZ`)

| Componente | nodeId |
|---|---|
| Status Bar | `bBqma` |
| Mobile Nav | `PvN67` |
| Tab Bar | `ggg9M` |

## Pantallas mobile (390px)

| Frame | nodeId | Feature |
|---|---|---|
| Mobile / Home | `rqTYe` | 21 |
| Mobile / Article | `k2AKJQ` | 21 |
| Mobile / Sign In | `ksJo2` | 21 |
| Mobile / Create Account | `K06an` | 21 |
| Mobile / Reset Password | `I9mwE` | 21 |
| Mobile / Check Your Email | `YPutl` | 21 |
| Mobile / New Password | `B4FXp` | 21 |
| Mobile / Write | `P9L6xs` | 21 |
| Mobile / Author Profile | `tC60Z` | 22 |
| Mobile / Topic | `i0dk9h` | 22 |
| Mobile / Authors | `xUDZJ` | 22 |
| Mobile / About | `E4IT27` | 22 |
| Mobile / Search Results | `qadJm` | 22 |
| Mobile / Search Empty | `Tyr47` | 22 |
| Mobile / Library | `XUkWY` | 22 |
| Mobile / Dashboard | `fXa3U` | 22 |
| Mobile / 404 | `Q2IWC` | 22 |
| Mobile / Settings | `tjxYs` | 22 |

## Cómo usar este mapa (features de UI)

1. Busca el nodeId del frame de tu feature.
2. Lee la estructura: `mcp pencil batch_get(nodeIds=["<id>"], readDepth=3)`.
   Si necesitas más profundidad, pide los hijos específicos (no subas
   readDepth global).
3. Obtén la referencia visual: `mcp pencil get_screenshot(nodeId)`.
4. Implementa contra eso — no contra tu memoria.
5. Las ilustraciones referenciadas como `images/generated-*.png` en el .pen
   están copiadas en `public/images/` (mismo nombre de archivo).
