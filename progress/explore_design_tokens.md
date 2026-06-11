# Explore — Tokens del diseño (feature 1: design_tokens_fonts)

> Verificado por el leader el 2026-06-10 con `mcp pencil get_variables` contra
> `my-blog.ui.lib.pen`. Los subagentes NO tienen acceso al MCP pencil: este
> archivo es la fuente de verdad verificada para implementer y reviewer.

## Salida exacta de `get_variables`

```json
{
  "variables": {
    "accent-primary":    { "type": "color",  "value": "#D4916E" },
    "accent-secondary":  { "type": "color",  "value": "#C4CFDE" },
    "border-subtle":     { "type": "color",  "value": "#C5BEB6" },
    "font-body":         { "type": "string", "value": "Inter" },
    "font-caption":      { "type": "string", "value": "Geist" },
    "font-heading":      { "type": "string", "value": "Playfair Display" },
    "radius-full":       { "type": "number", "value": 9999 },
    "radius-lg":         { "type": "number", "value": 8 },
    "radius-md":         { "type": "number", "value": 6 },
    "radius-xl":         { "type": "number", "value": 12 },
    "surface-card":      { "type": "color",  "value": "#FBF6EF" },
    "surface-primary":   { "type": "color",  "value": "#F3EBE2" },
    "surface-secondary": { "type": "color",  "value": "#C5BEB6" },
    "text-muted":        { "type": "color",  "value": "#6B6B6B" },
    "text-primary":      { "type": "color",  "value": "#1A1A1A" },
    "text-secondary":    { "type": "color",  "value": "#3D3D3D" }
  }
}
```

## Conclusiones

- Los 16 tokens coinciden **exactamente** con la tabla de `docs/design-map.md`
  (verificación 1:1, sin discrepancias).
- Textura de papel: `public/images/paper-grain.png` con `blendMode: multiply`
  sobre `surface-primary` (ver componente Paper Texture Swatch `TaE0U` en el
  design map).
- Fuentes a exponer vía `next/font`: Playfair Display → `--font-heading`,
  Inter → `--font-body`, Geist → `--font-caption`.
