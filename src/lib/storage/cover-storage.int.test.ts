import { afterAll, beforeAll, describe, expect, it } from 'vitest'

import {
  createAnonClient,
  createIntTestUser,
  deleteIntTestUser,
  type IntTestUser,
} from '@/lib/supabase/int-test-helpers'

import { COVERS_BUCKET } from './cover-upload'

// Feature 42 (cover_image_upload): RLS del bucket 'covers' de Supabase Storage.
//   * un usuario autenticado puede subir SOLO a su carpeta covers/<uid>/…
//   * NO puede escribir en la carpeta de otro usuario (insert denegado)
//   * la lectura del objeto es pública (anon lo sirve)
// Todo contra el stack local real (storage API), sin mocks. Usuarios desechables
// borrados en afterAll (cascade del auth user; los objetos se limpian explícito).

// Un PNG mínimo válido (1x1) como binario real de subida.
const PNG_1X1 = Uint8Array.from(
  atob(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg=='
  ),
  (char) => char.charCodeAt(0)
)

function pngBlob (): Blob {
  return new Blob([PNG_1X1], { type: 'image/png' })
}

describe('RLS del bucket covers (integración, stack local)', () => {
  const anon = createAnonClient()
  let owner: IntTestUser
  let intruder: IntTestUser
  const uploadedPaths: string[] = []

  beforeAll(async () => {
    owner = await createIntTestUser('int-cover-owner')
    intruder = await createIntTestUser('int-cover-intruder')
  })

  afterAll(async () => {
    // Limpieza explícita de objetos con el service_role (RLS lo salta). Borrar
    // los usuarios no borra automáticamente sus objetos de storage.
    const { createAdminClient } = await import('@/lib/supabase/int-test-helpers')
    const admin = createAdminClient()
    if (uploadedPaths.length > 0) {
      await admin.storage.from(COVERS_BUCKET).remove(uploadedPaths)
    }
    await deleteIntTestUser(owner.id)
    await deleteIntTestUser(intruder.id)
  })

  it('el dueño puede subir a su propia carpeta covers/<uid>/…', async () => {
    const path = `${owner.id}/cover-${Date.now()}.png`
    const { data, error } = await owner.client.storage
      .from(COVERS_BUCKET)
      .upload(path, pngBlob(), { contentType: 'image/png' })
    expect(error).toBeNull()
    expect(data?.path).toBe(path)
    uploadedPaths.push(path)
  })

  it('un usuario NO puede subir a la carpeta de otro (insert denegado por RLS)', async () => {
    // El intruder intenta escribir en covers/<owner.id>/…
    const path = `${owner.id}/intruso-${Date.now()}.png`
    const { data, error } = await intruder.client.storage
      .from(COVERS_BUCKET)
      .upload(path, pngBlob(), { contentType: 'image/png' })
    expect(error).not.toBeNull()
    expect(data).toBeNull()

    // Y el objeto NO existe (no se creó por una vía lateral).
    const { data: listed } = await anon.storage
      .from(COVERS_BUCKET)
      .list(owner.id, { search: path.split('/')[1] })
    expect(listed?.some((obj) => obj.name === path.split('/')[1])).toBe(false)
  })

  it('anon NO puede subir nada (no es authenticated)', async () => {
    const path = `${owner.id}/anon-${Date.now()}.png`
    const { error } = await anon.storage
      .from(COVERS_BUCKET)
      .upload(path, pngBlob(), { contentType: 'image/png' })
    expect(error).not.toBeNull()
  })

  it('la lectura del cover es pública: getPublicUrl resuelve a un objeto descargable por anon', async () => {
    const path = `${owner.id}/public-read-${Date.now()}.png`
    const { error: uploadError } = await owner.client.storage
      .from(COVERS_BUCKET)
      .upload(path, pngBlob(), { contentType: 'image/png' })
    expect(uploadError).toBeNull()
    uploadedPaths.push(path)

    const { data: pub } = anon.storage.from(COVERS_BUCKET).getPublicUrl(path)
    expect(pub.publicUrl).toContain(`/storage/v1/object/public/${COVERS_BUCKET}/${path}`)

    // El objeto se sirve realmente sin sesión (HTTP 200).
    const response = await fetch(pub.publicUrl)
    expect(response.ok).toBe(true)
    expect(response.headers.get('content-type')).toContain('image/png')
  })

  it('un usuario NO puede borrar el cover de otro (delete denegado por RLS)', async () => {
    const path = `${owner.id}/keep-${Date.now()}.png`
    const { error: uploadError } = await owner.client.storage
      .from(COVERS_BUCKET)
      .upload(path, pngBlob(), { contentType: 'image/png' })
    expect(uploadError).toBeNull()
    uploadedPaths.push(path)

    // El intruder intenta borrarlo: la API no lanza error pero NO borra nada.
    await intruder.client.storage.from(COVERS_BUCKET).remove([path])

    // Sigue ahí (público): se descarga con 200.
    const { data: pub } = anon.storage.from(COVERS_BUCKET).getPublicUrl(path)
    const response = await fetch(pub.publicUrl)
    expect(response.ok).toBe(true)
  })
})
