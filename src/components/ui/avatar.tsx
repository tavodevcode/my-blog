import Image from 'next/image'

// Fiel a fT0hS del frame Components (gd7Nc): ellipse 36×36 con fill imagen.
// Tamaños usados en el diseño: 36 (base) y 28 (meta de Post Card).
// `outlined` añade el stroke crayon 1.5 de la variante de nav.

export interface AvatarProps {
  src: string
  alt: string
  /** Diámetro en px. Por defecto 36 (tamaño base del .pen). */
  size?: number
  /** Stroke crayon 1.5 (variante del avatar en el Top Nav). */
  outlined?: boolean
  className?: string
}

const BASE_SIZE = 36

export function Avatar ({ src, alt, size = BASE_SIZE, outlined = false, className = '' }: AvatarProps) {
  const outlineClass = outlined ? ' border-[1.5px] border-crayon' : ''
  return (
    <Image
      src={src}
      alt={alt}
      width={size}
      height={size}
      // El diámetro viene por prop: el inline style fija el tamaño renderizado
      // sin generar clases Tailwind dinámicas (que el scanner no detectaría).
      style={{ width: size, height: size }}
      className={`rounded-full object-cover${outlineClass} ${className}`.trim()}
    />
  )
}
