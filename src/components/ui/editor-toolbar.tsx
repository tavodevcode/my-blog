import { Bold, Code, Image, Italic, Link, List, Quote, Underline } from 'lucide-react'

// Toolbar del editor /write, fiel al pill del frame Mkyd0: surface-card,
// radius-full, padding [10,20], gap 18, sombra featured; 8 iconos 18
// text-secondary con 2 separadores 1×18 border-subtle. Es DECORATIVA
// (aria-hidden): el contenido del blog es texto plano como el seed, así que
// no se renderizan botones muertos clickeables (decisión documentada en
// progress/explore_write_post.md).

const GROUPS = [
  [Bold, Italic, Underline],
  [Link, Quote, List],
  [Image, Code],
] as const

export interface EditorToolbarProps {
  /** Clases extra del consumidor (p. ej. max-md:hidden en /write: el frame mobile usa el M Toolbar inferior). */
  className?: string
}

export function EditorToolbar ({ className = '' }: EditorToolbarProps) {
  return (
    <div
      aria-hidden='true'
      className={`flex items-center gap-[18px] self-start rounded-full bg-surface-card px-5 py-2.5 shadow-featured ${className}`.trim()}
    >
      {GROUPS.map((icons, groupIndex) => (
        // El grupo es estático: el índice es una key estable.
        <div key={groupIndex} className='flex items-center gap-[18px]'>
          {groupIndex > 0 && <span className='h-[18px] w-px bg-border-subtle' />}
          {icons.map((Icon, iconIndex) => (
            <Icon key={iconIndex} className='h-[18px] w-[18px] text-text-secondary' />
          ))}
        </div>
      ))}
    </div>
  )
}
