import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { TransitionLink } from './transition-link'

const navigate = vi.fn()

vi.mock('@/components/providers/transition-router-provider', () => ({
  useTransitionRouter: () => mockRouter,
}))

let mockRouter: { navigate: typeof navigate } | null = { navigate }

afterEach(() => {
  navigate.mockClear()
  mockRouter = { navigate }
})

describe('TransitionLink', () => {
  it('renderiza un <a> con el href reenviado', () => {
    render(<TransitionLink href='/topics'>Topics</TransitionLink>)
    expect(screen.getByRole('link', { name: 'Topics' })).toHaveAttribute('href', '/topics')
  })

  it('click normal: preventDefault y llama navigate con el href', async () => {
    render(<TransitionLink href='/about'>About</TransitionLink>)
    await userEvent.click(screen.getByRole('link', { name: 'About' }))
    expect(navigate).toHaveBeenCalledWith('/about', { replace: undefined, scroll: undefined })
  })

  it('reenvía replace y scroll a navigate', async () => {
    render(<TransitionLink href='/library' replace scroll={false}>Library</TransitionLink>)
    await userEvent.click(screen.getByRole('link', { name: 'Library' }))
    expect(navigate).toHaveBeenCalledWith('/library', { replace: true, scroll: false })
  })

  it('click con metaKey: NO llama navigate (deja el comportamiento nativo)', () => {
    render(<TransitionLink href='/about'>About</TransitionLink>)
    fireEvent.click(screen.getByRole('link', { name: 'About' }), { metaKey: true })
    expect(navigate).not.toHaveBeenCalled()
  })

  it('target="_blank": NO llama navigate', async () => {
    render(<TransitionLink href='/about' target='_blank'>About</TransitionLink>)
    await userEvent.click(screen.getByRole('link', { name: 'About' }))
    expect(navigate).not.toHaveBeenCalled()
  })

  it('href externo: NO llama navigate', async () => {
    render(<TransitionLink href='https://example.com'>External</TransitionLink>)
    await userEvent.click(screen.getByRole('link', { name: 'External' }))
    expect(navigate).not.toHaveBeenCalled()
  })

  it('href hash-only (#foo): NO llama navigate (cae al ancla nativo)', async () => {
    render(<TransitionLink href='#foo'>Latest</TransitionLink>)
    await userEvent.click(screen.getByRole('link', { name: 'Latest' }))
    expect(navigate).not.toHaveBeenCalled()
  })

  it('llama al onClick provisto antes de navegar', async () => {
    const onClick = vi.fn()
    render(<TransitionLink href='/about' onClick={onClick}>About</TransitionLink>)
    await userEvent.click(screen.getByRole('link', { name: 'About' }))
    expect(onClick).toHaveBeenCalledTimes(1)
    expect(navigate).toHaveBeenCalledTimes(1)
  })

  it('si el onClick provisto hace preventDefault, NO navega', async () => {
    const onClick = vi.fn((e: React.MouseEvent) => e.preventDefault())
    render(<TransitionLink href='/about' onClick={onClick}>About</TransitionLink>)
    await userEvent.click(screen.getByRole('link', { name: 'About' }))
    expect(onClick).toHaveBeenCalledTimes(1)
    expect(navigate).not.toHaveBeenCalled()
  })

  it('fuera del provider (router null): NO navega, deja el <Link> nativo', async () => {
    mockRouter = null
    render(<TransitionLink href='/about'>About</TransitionLink>)
    await userEvent.click(screen.getByRole('link', { name: 'About' }))
    expect(navigate).not.toHaveBeenCalled()
  })
})
