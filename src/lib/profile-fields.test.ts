import { describe, expect, it } from 'vitest'
import {
  normalizeUsername,
  readProfileFields,
  validateProfileFields,
  type ProfileFieldValues,
} from './profile-fields'

function makeFields (overrides: Partial<ProfileFieldValues> = {}): ProfileFieldValues {
  return {
    name: 'June Okafor',
    username: 'june-okafor',
    bio: 'Editor by day, eraser by night.',
    avatar: '/images/generated-1781129325239.png',
    ...overrides,
  }
}

describe('readProfileFields', () => {
  it('lee y recorta los campos del FormData, normalizando el username', () => {
    const formData = new FormData()
    formData.set('name', '  June Okafor  ')
    formData.set('username', '  June-Okafor ')
    formData.set('bio', ' Craft notes. ')
    formData.set('avatar', '/images/generated-1781129325239.png')

    expect(readProfileFields(formData)).toEqual({
      name: 'June Okafor',
      username: 'june-okafor',
      bio: 'Craft notes.',
      avatar: '/images/generated-1781129325239.png',
    })
  })

  it('bio y avatar vacíos se leen como null (columnas nullables)', () => {
    const formData = new FormData()
    formData.set('name', 'June')
    formData.set('username', 'june')
    formData.set('bio', '   ')
    formData.set('avatar', '')

    const fields = readProfileFields(formData)
    expect(fields.bio).toBeNull()
    expect(fields.avatar).toBeNull()
  })
})

describe('normalizeUsername', () => {
  it('baja a minúsculas y recorta espacios', () => {
    expect(normalizeUsername('  MayaLinde ')).toBe('mayalinde')
  })
})

describe('validateProfileFields', () => {
  it('campos válidos no producen errores (bio y avatar opcionales)', () => {
    expect(validateProfileFields(makeFields())).toEqual({})
    expect(validateProfileFields(makeFields({ bio: null, avatar: null }))).toEqual({})
  })

  it('name vacío produce error de name', () => {
    const errors = validateProfileFields(makeFields({ name: '' }))
    expect(errors.name).toMatch(/display name/i)
  })

  it('username vacío, corto o demasiado largo produce error de username', () => {
    expect(validateProfileFields(makeFields({ username: '' })).username).toMatch(/username/i)
    expect(validateProfileFields(makeFields({ username: 'ab' })).username)
      .toBe('Usernames need between 3 and 39 characters.')
    expect(validateProfileFields(makeFields({ username: 'a'.repeat(40) })).username)
      .toBe('Usernames need between 3 and 39 characters.')
  })

  it('caracteres fuera de [a-z0-9-] producen error de formato', () => {
    expect(validateProfileFields(makeFields({ username: 'june okafor' })).username)
      .toMatch(/lowercase letters, numbers and hyphens/)
    expect(validateProfileFields(makeFields({ username: 'june_okafor' })).username)
      .toMatch(/lowercase letters, numbers and hyphens/)
  })

  it('los bordes del CHECK de la DB (3 y 39) son válidos', () => {
    expect(validateProfileFields(makeFields({ username: 'abc' }))).toEqual({})
    expect(validateProfileFields(makeFields({ username: 'a'.repeat(39) }))).toEqual({})
  })
})
