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

  // i18n (feature 57): el núcleo es puro y devuelve CÓDIGOS de error estables
  // (la Server Action los traduce vía `errors.settings`). Se asertan los códigos.
  it('name vacío produce el código de name vacío', () => {
    const errors = validateProfileFields(makeFields({ name: '' }))
    expect(errors.name).toBe('nameEmpty')
  })

  it('username vacío, corto o demasiado largo produce su código de username', () => {
    expect(validateProfileFields(makeFields({ username: '' })).username).toBe('usernameEmpty')
    expect(validateProfileFields(makeFields({ username: 'ab' })).username).toBe('usernameLength')
    expect(validateProfileFields(makeFields({ username: 'a'.repeat(40) })).username)
      .toBe('usernameLength')
  })

  it('caracteres fuera de [a-z0-9-] producen el código de formato', () => {
    expect(validateProfileFields(makeFields({ username: 'june okafor' })).username)
      .toBe('usernameFormat')
    expect(validateProfileFields(makeFields({ username: 'june_okafor' })).username)
      .toBe('usernameFormat')
  })

  it('los bordes del CHECK de la DB (3 y 39) son válidos', () => {
    expect(validateProfileFields(makeFields({ username: 'abc' }))).toEqual({})
    expect(validateProfileFields(makeFields({ username: 'a'.repeat(39) }))).toEqual({})
  })
})
