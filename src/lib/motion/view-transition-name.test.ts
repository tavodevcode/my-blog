import { describe, expect, it } from 'vitest'
import { sharedElementStyle, viewTransitionName } from '@/lib/motion/view-transition-name'

describe('viewTransitionName', () => {
  it('deriva el nombre del grupo y del id', () => {
    expect(viewTransitionName('postCover', 'morning-pages')).toBe('post-cover-morning-pages')
    expect(viewTransitionName('postTitle', 'morning-pages')).toBe('post-title-morning-pages')
    expect(viewTransitionName('authorAvatar', 'june')).toBe('author-avatar-june')
    expect(viewTransitionName('topicCrest', 'essays')).toBe('topic-crest-essays')
    expect(viewTransitionName('topicTitle', 'essays')).toBe('topic-title-essays')
  })

  it('genera nombres únicos para ids distintos del mismo grupo', () => {
    const a = viewTransitionName('postCover', 'slug-a')
    const b = viewTransitionName('postCover', 'slug-b')
    expect(a).not.toBe(b)
  })

  it('sanea caracteres no válidos para un custom-ident CSS', () => {
    expect(viewTransitionName('postCover', 'a/b c.d')).toBe('post-cover-a-b-c-d')
  })
})

describe('sharedElementStyle', () => {
  it('devuelve un style con viewTransitionName y nada más', () => {
    const style = sharedElementStyle('authorAvatar', 'marta')
    expect(style).toEqual({ viewTransitionName: 'author-avatar-marta' })
  })
})
