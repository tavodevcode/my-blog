import Image from 'next/image'
import type { CSSProperties } from 'react'

// Fiel a fT0hS del frame Components (gd7Nc): ellipse 36×36 con fill imagen.
// Tamaños usados en el diseño: 36 (base) y 28 (meta de Post Card).
// `outlined` añade el stroke crayon 1.5 de la variante de nav.
// `sizeMobile` (f22): los frames Mobile/* encogen algunos avatares (92 en el
// Profile Header tC60Z, 62 en las cards de xUDZJ); el diámetro pasa entonces
// por CSS vars + clases estáticas para que el override <768px sea posible
// (un inline width/height ganaría siempre a las clases max-md:).

export interface AvatarProps {
  src: string
  alt: string
  /** Diámetro en px. Por defecto 36 (tamaño base del .pen). */
  size?: number
  /** Diámetro <768px (frames Mobile/*, f22). Sin él, `size` aplica siempre. */
  sizeMobile?: number
  /** Stroke crayon 1.5 (variante del avatar en el Top Nav). */
  outlined?: boolean
  /**
   * `view-transition-name` para el morfeo de shared element (f25): el avatar
   * de una card de autor morfea hacia el del header de perfil. Solo lo pasan
   * los callers donde el autor es único en la página (cards de autor +
   * perfil), nunca los bylines del feed (un autor puede repetirse → colisión).
   */
  viewTransitionName?: string
  className?: string
}

const BASE_SIZE = 36

export function Avatar ({ src, alt, size = BASE_SIZE, sizeMobile, outlined = false, viewTransitionName, className = '' }: AvatarProps) {
  const outlineClass = outlined ? ' border-[1.5px] border-crayon' : ''
  const responsive = sizeMobile !== undefined
  const sizeClass = responsive
    ? ' h-[var(--avatar-size)] w-[var(--avatar-size)] max-md:h-[var(--avatar-size-m)] max-md:w-[var(--avatar-size-m)]'
    : ''
  // Las CSS custom properties (y viewTransitionName) no están en el tipo
  // CSSProperties: cast puntual.
  const style: CSSProperties = responsive
    ? ({ '--avatar-size': `${size}px`, '--avatar-size-m': `${sizeMobile}px` } as CSSProperties)
    : { width: size, height: size }
  if (viewTransitionName !== undefined) {
    (style as Record<string, string>).viewTransitionName = viewTransitionName
  }
  return (
    <Image
      src={src}
      alt={alt}
      width={size}
      height={size}
      // El diámetro viene por prop: el inline style fija el tamaño renderizado
      // sin generar clases Tailwind dinámicas (que el scanner no detectaría).
      style={style}
      className={`rounded-full object-cover${outlineClass}${sizeClass} ${className}`.trim()}
    />
  )
}
