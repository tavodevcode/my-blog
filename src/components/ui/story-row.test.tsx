import { render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import type { WriterStory } from '@/lib/queries/get-writer-stories'

import { StoryRow } from './story-row'

// El menú (client island) importa la server action: se aísla.
vi.mock('@/lib/actions/posts', () => ({
  deleteDraft: vi.fn(),
}))

function makeStory (overrides: Partial<WriterStory>): WriterStory {
  return {
    id: '00000000-0000-4000-a000-000000000001',
    title: 'On writing second drafts',
    slug: 'on-writing-second-drafts',
    status: 'published',
    published_at: '2026-06-06T09:00:00Z',
    updated_at: '2026-06-06T09:00:00Z',
    content: 'palabra '.repeat(440),
    archived_at: null,
    claps: 12,
    bookmarks: 3,
    ...overrides,
  }
}

describe('StoryRow', () => {
  it('lleva la clase de hover sutil de fila (microinteracción f26)', () => {
    render(<ul><StoryRow story={makeStory({})} /></ul>)
    expect(screen.getByRole('listitem')).toHaveClass('motion-row')
  })

  it('published: título Playfair 19, meta real y pill Published accent-secondary', () => {
    render(<ul><StoryRow story={makeStory({})} /></ul>)
    expect(
      screen.getByRole('heading', { level: 3, name: 'On writing second drafts' })
    ).toHaveClass('font-heading', 'text-[19px]', 'font-bold')
    expect(screen.getByText('Published · Jun 6 · 12 claps · 3 bookmarks')).toHaveClass(
      'font-caption', 'text-xs', 'text-text-muted'
    )
    expect(screen.getByText('Published')).toHaveClass('bg-accent-secondary')
  })

  it('draft: meta "Draft · edited … · words · min read" y pill Draft surface-secondary', () => {
    render(
      <ul>
        <StoryRow
          story={makeStory({
            status: 'draft',
            published_at: null,
            updated_at: new Date().toISOString(),
            content: 'palabra '.repeat(412),
            claps: 0,
            bookmarks: 0,
          })}
        />
      </ul>
    )
    expect(
      screen.getByText('Draft · edited today · 412 words · ~2 min read')
    ).toBeInTheDocument()
    expect(screen.getByText('Draft')).toHaveClass('bg-surface-secondary')
  })

  it('incluye el menú ellipsis de la fila (Row More del frame)', () => {
    render(<ul><StoryRow story={makeStory({})} /></ul>)
    expect(
      screen.getByRole('button', { name: 'Actions for On writing second drafts' })
    ).toHaveAttribute('aria-haspopup', 'menu')
  })
})
