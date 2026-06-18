import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { renderWithIntl } from '@/test/render-intl'
import { LanguageSwitcher } from './language-switcher'

// El selector cambia el locale conservando la ruta vía router.replace(pathname,
// {locale}) de @/i18n/navigation. Mockeamos ese router para espiar replace y
// fijamos el pathname (sin prefijo). El locale activo lo provee renderWithIntl.
const replaceMock = vi.fn()
const { usePathnameMock } = vi.hoisted(() => ({
  usePathnameMock: vi.fn<() => string>(() => '/post/el-rio'),
}))

vi.mock('@/i18n/navigation', () => ({
  usePathname: usePathnameMock,
  useRouter: () => ({ replace: replaceMock, push: vi.fn(), prefetch: vi.fn() }),
}))

afterEach(() => {
  replaceMock.mockClear()
  usePathnameMock.mockReturnValue('/post/el-rio')
})

describe('LanguageSwitcher', () => {
  it('es un grupo accesible con dos botones ES/EN; el activo marca aria-pressed', () => {
    renderWithIntl(<LanguageSwitcher />, { locale: 'es' })
    const group = screen.getByRole('group', { name: 'Idioma' })
    const es = within(group).getByRole('button', { name: 'Español' })
    const en = within(group).getByRole('button', { name: 'Inglés' })
    expect(es).toHaveAttribute('aria-pressed', 'true')
    expect(en).toHaveAttribute('aria-pressed', 'false')
    expect(es).toHaveTextContent('ES')
    expect(en).toHaveTextContent('EN')
  })

  it('en locale en marca EN como activo', () => {
    renderWithIntl(<LanguageSwitcher />, { locale: 'en' })
    expect(screen.getByRole('button', { name: 'English' })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByRole('button', { name: 'Spanish' })).toHaveAttribute('aria-pressed', 'false')
  })

  it('clicar el otro idioma llama router.replace con el mismo path y el nuevo locale', async () => {
    const user = userEvent.setup()
    renderWithIntl(<LanguageSwitcher />, { locale: 'es' })

    await user.click(screen.getByRole('button', { name: 'Inglés' }))

    expect(replaceMock).toHaveBeenCalledTimes(1)
    expect(replaceMock).toHaveBeenCalledWith('/post/el-rio', { locale: 'en' })
  })

  it('clicar el idioma ya activo NO navega (evita un replace inútil)', async () => {
    const user = userEvent.setup()
    renderWithIntl(<LanguageSwitcher />, { locale: 'es' })

    await user.click(screen.getByRole('button', { name: 'Español' }))

    expect(replaceMock).not.toHaveBeenCalled()
  })
})
