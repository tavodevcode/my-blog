import { Bold, Code, Image, Italic, Link, List, Quote, Underline } from 'lucide-react'
import { WavyRule } from '@/components/ui/wavy-rule'

// M Toolbar del frame Mobile/Write (P9L6xs): barra INFERIOR fija solo <768px
// (md:hidden), fill surface-card con regla wavy superior, padding
// [12,24,26,24] (extra bottom = safe area del diseño) y los mismos 8 iconos
// del EditorToolbar desktop a 19px text-secondary, en space-between sin
// separadores. Es DECORATIVA (aria-hidden), por la misma decisión de la f10:
// el contenido del blog es texto plano y no se renderizan botones muertos.

const ICONS = [Bold, Italic, Underline, Link, Quote, List, Image, Code] as const

export function MobileEditorToolbar () {
  return (
    <div
      aria-hidden='true'
      className='fixed inset-x-0 bottom-0 z-20 flex items-center justify-between bg-surface-card px-6 pb-[26px] pt-3 md:hidden'
    >
      <WavyRule position='top' />
      {ICONS.map((Icon, index) => (
        // La fila es estática: el índice es una key estable.
        <Icon key={index} className='h-[19px] w-[19px] text-text-secondary' />
      ))}
    </div>
  )
}
