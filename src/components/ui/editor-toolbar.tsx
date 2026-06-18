import { Bold, Code, CodeXml, Image, Italic, Link, List, Quote } from 'lucide-react'
import { useTranslations } from 'next-intl'
import type { ComponentType } from 'react'
import type { MarkdownCommand } from '@/lib/editor/markdown-insert'

// Toolbar del editor /write, fiel al pill del frame Mkyd0: surface-card,
// radius-full, padding [10,20], gap 18, sombra featured; 8 iconos 18
// text-secondary con 2 separadores 1×18 border-subtle. Desde la f39 es
// FUNCIONAL: cada icono es un <button type="button"> con aria-label que inserta
// markdown en el cuerpo vía onCommand. La forma del pill no cambia. i18n (f57):
// los aria-label/title salen de forms.write.format* por locale.
//
// DECISIÓN Underline (f39): markdown no tiene subrayado y react-markdown no
// interpreta HTML crudo (un <u> quedaría como texto literal, no subrayado), así
// que el botón Underline del diseño decorativo se sustituye por "Inline code"
// (icono Code). El bloque de código (<>) usa CodeXml. Es una desviación de un
// solo icono respecto al pill decorativo, documentada en el informe.

interface ToolbarButtonSpec {
  command: MarkdownCommand
  /** Clave de forms.write.* con el aria-label del botón. */
  labelKey: string
  Icon: ComponentType<{ className?: string }>
}

const GROUPS: ToolbarButtonSpec[][] = [
  [
    { command: 'bold', labelKey: 'formatBold', Icon: Bold },
    { command: 'italic', labelKey: 'formatItalic', Icon: Italic },
    { command: 'codeInline', labelKey: 'formatInlineCode', Icon: Code },
  ],
  [
    { command: 'link', labelKey: 'formatLink', Icon: Link },
    { command: 'quote', labelKey: 'formatQuote', Icon: Quote },
    { command: 'list', labelKey: 'formatList', Icon: List },
  ],
  [
    { command: 'image', labelKey: 'formatImage', Icon: Image },
    { command: 'codeBlock', labelKey: 'formatCodeBlock', Icon: CodeXml },
  ],
]

export interface EditorToolbarProps {
  /** Inserta el markdown del comando en el cuerpo (ref del editor). */
  onCommand: (command: MarkdownCommand) => void
  /** Clases extra del consumidor (p. ej. max-md:hidden en /write: el frame mobile usa el M Toolbar inferior). */
  className?: string
}

export function EditorToolbar ({ onCommand, className = '' }: EditorToolbarProps) {
  const t = useTranslations('forms.write')
  return (
    <div
      role='toolbar'
      aria-label={t('formatting')}
      className={`flex items-center gap-[18px] self-start rounded-full bg-surface-card px-5 py-2.5 shadow-featured ${className}`.trim()}
    >
      {GROUPS.map((group, groupIndex) => (
        // El grupo es estático: el índice es una key estable.
        <div key={groupIndex} className='flex items-center gap-[18px]'>
          {groupIndex > 0 && <span aria-hidden='true' className='h-[18px] w-px bg-border-subtle' />}
          {group.map(({ command, labelKey, Icon }) => {
            const label = t(labelKey)
            return (
              <button
                key={command}
                type='button'
                aria-label={label}
                title={label}
                onClick={() => onCommand(command)}
                className='text-text-secondary transition-colors hover:text-text-primary'
              >
                <Icon className='h-[18px] w-[18px]' />
              </button>
            )
          })}
        </div>
      ))}
    </div>
  )
}
