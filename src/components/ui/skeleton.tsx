// Bloque base de los skeletons de carga (LOADING — SKELETON del frame
// System States R13FeO): rectángulo en surface-secondary al 50% sobre el
// fondo de papel, con pulso. El radio viaja SIEMPRE en className (rounded-md
// para líneas, rounded-full para avatares/pills, rounded-xl para covers):
// un radio por defecto aquí competiría con esos overrides y ganaría el que
// caiga después en el CSS generado, no el del caller. Cada bloque es
// decorativo (aria-hidden): los loading.tsx anuncian el estado una sola vez
// con un role="status" sr-only, no shape a shape.

export interface SkeletonProps {
  className?: string
}

export function Skeleton ({ className = '' }: SkeletonProps) {
  return (
    <div
      aria-hidden='true'
      data-testid='skeleton'
      className={`animate-pulse bg-surface-secondary/50 ${className}`.trim()}
    />
  )
}
