'use client'

import { Plus, X } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { useState } from 'react'
import { TagPill } from '@/components/ui/tag-pill'
import type { Topic } from '@/lib/queries/get-topics'

// Fila TAGS del Story Settings de Mkyd0: TagPills seleccionadas + pill
// outline "Add tag" (plus 12 + Geist 12 muted, stroke border-subtle,
// radius-full, padding [5,14]). El diseño no define el selector: se abre una
// lista accesible con los topics EXISTENTES del seed (getTopics, f5) —
// decisión documentada en progress/explore_write_post.md. Cada pill
// seleccionada se puede quitar; el server action exige ≥1 para publicar.

export interface TopicTagPickerProps {
  /** Todos los topics disponibles (getTopics). */
  topics: Topic[]
  selected: Topic[]
  onAdd: (topic: Topic) => void
  onRemove: (topicId: string) => void
}

export function TopicTagPicker ({ topics, selected, onAdd, onRemove }: TopicTagPickerProps) {
  const t = useTranslations('forms.write')
  const [open, setOpen] = useState(false)
  const selectedIds = new Set(selected.map((topic) => topic.id))
  const available = topics.filter((topic) => !selectedIds.has(topic.id))

  return (
    <div className='relative flex flex-wrap items-center gap-2'>
      {selected.map((topic) => (
        <button
          key={topic.id}
          type='button'
          aria-label={t('removeTag', { name: topic.name })}
          onClick={() => onRemove(topic.id)}
          className='rounded-full'
        >
          <TagPill className='gap-1.5'>
            {topic.name}
            <X aria-hidden='true' className='h-3 w-3 text-text-secondary' />
          </TagPill>
        </button>
      ))}

      {available.length > 0 && (
        <button
          type='button'
          aria-haspopup='menu'
          aria-expanded={open}
          onClick={() => setOpen((current) => !current)}
          className='flex items-center gap-1 rounded-full border border-border-subtle px-3.5 py-[5px] font-caption text-xs text-text-muted'
        >
          <Plus aria-hidden='true' className='h-3 w-3' />
          {t('addTag')}
        </button>
      )}

      {open && available.length > 0 && (
        <div
          role='menu'
          aria-label={t('availableTags')}
          className='absolute left-0 top-[calc(100%+8px)] z-10 flex max-h-56 w-full flex-col overflow-y-auto rounded-xl border border-border-subtle bg-surface-card p-1.5 shadow-featured'
        >
          {available.map((topic) => (
            <button
              key={topic.id}
              type='button'
              role='menuitem'
              onClick={() => {
                onAdd(topic)
                setOpen(false)
              }}
              className='rounded-lg px-3 py-2 text-left font-body text-sm text-text-primary hover:bg-surface-primary'
            >
              {topic.name}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
