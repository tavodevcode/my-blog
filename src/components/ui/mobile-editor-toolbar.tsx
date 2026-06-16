import { Bold, Code, CodeXml, Image, Italic, Link, List, Quote } from 'lucide-react'
import type { ComponentType } from 'react'
import { WavyRule } from '@/components/ui/wavy-rule'
import type { MarkdownCommand } from '@/lib/editor/markdown-insert'

// M Toolbar del frame Mobile/Write (P9L6xs): barra INFERIOR fija solo <768px
// (md:hidden), fill surface-card con regla wavy superior, padding
// [12,24,26,24] (extra bottom = safe area del diseño) y los mismos 8 iconos
// del EditorToolbar desktop a 19px text-secondary, en space-between sin
// separadores. Desde la f39 es FUNCIONAL: cada icono es un <button> que inserta
// markdown vía onCommand (mismo orden y decisión Underline→Inline code que el
// toolbar desktop). La forma de la barra no cambia.

interface ToolbarIconSpec {
  command: MarkdownCommand
  label: string
  Icon: ComponentType<{ className?: string }>
}

const ICONS: ToolbarIconSpec[] = [
  { command: 'bold', label: 'Bold', Icon: Bold },
  { command: 'italic', label: 'Italic', Icon: Italic },
  { command: 'codeInline', label: 'Inline code', Icon: Code },
  { command: 'link', label: 'Insert link', Icon: Link },
  { command: 'quote', label: 'Quote', Icon: Quote },
  { command: 'list', label: 'Bulleted list', Icon: List },
  { command: 'image', label: 'Insert image', Icon: Image },
  { command: 'codeBlock', label: 'Code block', Icon: CodeXml },
]

export interface MobileEditorToolbarProps {
  /** Inserta el markdown del comando en el cuerpo (ref del editor). */
  onCommand: (command: MarkdownCommand) => void
}

export function MobileEditorToolbar ({ onCommand }: MobileEditorToolbarProps) {
  return (
    <div
      role='toolbar'
      aria-label='Formatting'
      className='fixed inset-x-0 bottom-0 z-20 flex items-center justify-between bg-surface-card px-6 pb-[26px] pt-3 md:hidden'
    >
      <WavyRule position='top' />
      {ICONS.map(({ command, label, Icon }) => (
        <button
          key={command}
          type='button'
          aria-label={label}
          title={label}
          onClick={() => onCommand(command)}
          className='text-text-secondary'
        >
          <Icon className='h-[19px] w-[19px]' />
        </button>
      ))}
    </div>
  )
}
