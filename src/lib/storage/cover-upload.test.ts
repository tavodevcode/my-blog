import { describe, expect, it } from 'vitest'

import {
  ACCEPTED_COVER_TYPES,
  COVER_ACCEPT_ATTR,
  MAX_COVER_BYTES,
  buildCoverPath,
  validateCoverFile,
} from './cover-upload'

describe('validateCoverFile', () => {
  it('acepta png, jpeg y webp dentro del límite de tamaño', () => {
    for (const type of ACCEPTED_COVER_TYPES) {
      expect(validateCoverFile({ type, size: 1024 })).toEqual({ ok: true })
    }
  })

  it('rechaza un tipo no soportado con una CLAVE de error i18n (f57)', () => {
    const result = validateCoverFile({ type: 'image/gif', size: 1024 })
    expect(result.ok).toBe(false)
    if (result.ok) throw new Error('debería rechazar gif')
    // cover-upload es puro y locale-agnóstico: devuelve la clave que el
    // CoverImagePicker traduce con forms.write.coverPicker (no un string).
    expect(result.error).toBe('errorInvalidType')
  })

  it('rechaza un PDF (no imagen)', () => {
    expect(validateCoverFile({ type: 'application/pdf', size: 1024 }).ok).toBe(false)
  })

  it('rechaza un archivo por encima del límite de 5 MB con la clave errorTooLarge', () => {
    const result = validateCoverFile({ type: 'image/png', size: MAX_COVER_BYTES + 1 })
    expect(result.ok).toBe(false)
    if (result.ok) throw new Error('debería rechazar el archivo grande')
    expect(result.error).toBe('errorTooLarge')
  })

  it('acepta un archivo justo en el límite de 5 MB', () => {
    expect(validateCoverFile({ type: 'image/png', size: MAX_COVER_BYTES })).toEqual({ ok: true })
  })

  it('rechaza un archivo vacío', () => {
    const result = validateCoverFile({ type: 'image/png', size: 0 })
    expect(result.ok).toBe(false)
  })
})

describe('buildCoverPath', () => {
  const uid = 'aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee'

  it('coloca el objeto en la carpeta del usuario (primer segmento = uid)', () => {
    const path = buildCoverPath(uid, 'My Cover.png', 'image/png')
    expect(path.startsWith(`${uid}/`)).toBe(true)
    expect(path.split('/')[0]).toBe(uid)
  })

  it('deriva la extensión del MIME, no del nombre original', () => {
    expect(buildCoverPath(uid, 'photo.HEIC', 'image/jpeg').endsWith('.jpg')).toBe(true)
    expect(buildCoverPath(uid, 'art', 'image/webp').endsWith('.webp')).toBe(true)
    expect(buildCoverPath(uid, 'shot.jpeg', 'image/png').endsWith('.png')).toBe(true)
  })

  it('slugifica el nombre base y añade un sufijo aleatorio (paths únicos)', () => {
    const a = buildCoverPath(uid, 'Sunset Over Water.png', 'image/png')
    const b = buildCoverPath(uid, 'Sunset Over Water.png', 'image/png')
    expect(a).toContain('sunset-over-water-')
    expect(a).not.toBe(b)
  })

  it('cae a "cover" cuando el nombre no produce slug', () => {
    expect(buildCoverPath(uid, '!!!.png', 'image/png')).toContain(`${uid}/cover-`)
  })
})

describe('constantes de configuración', () => {
  it('COVER_ACCEPT_ATTR lista los MIME aceptados separados por coma', () => {
    expect(COVER_ACCEPT_ATTR).toBe('image/png,image/jpeg,image/webp')
  })
})
