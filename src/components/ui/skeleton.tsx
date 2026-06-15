// Bloque base de los skeletons de carga (LOADING — SKELETON del frame
// System States R13FeO, componente WF7s1): rectángulo en border-subtle al
// 50% sobre el fondo de papel, con pulso. El color del placeholder es el del
// .pen (border-subtle light @ 50% alpha, verificado vía MCP pencil en
// progress/design-refs/pencil-dark-toggle-loading.md §3). Se usa el TOKEN
// border-subtle (no hex): en light es idéntico a surface-secondary, pero en
// dark border-subtle es más claro que surface-secondary y da más contraste
// sobre el surface, así el skeleton sigue visible. El radio viaja SIEMPRE en
// className (rounded-md para líneas, rounded-full para avatares/pills,
// rounded-xl para covers): un radio por defecto aquí competiría con esos
// overrides y ganaría el que caiga después en el CSS generado, no el del
// caller. Cada bloque es decorativo (aria-hidden): los loading.tsx anuncian
// el estado una sola vez con un role="status" sr-only, no shape a shape.

export interface SkeletonProps {
  className?: string
}

export function Skeleton ({ className = '' }: SkeletonProps) {
  return (
    <div
      aria-hidden='true'
      data-testid='skeleton'
      className={`animate-pulse bg-border-subtle/50 ${className}`.trim()}
    />
  )
}
