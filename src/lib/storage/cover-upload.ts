import type { TypedSupabaseClient } from '@/lib/supabase/server'

import { slugify } from '@/lib/slugify'

// Subida del cover del editor /write al bucket 'covers' de Supabase Storage
// (feature 42). La validación (tipo/tamaño) es PURA y testeable sin red; la
// subida recibe el cliente @supabase/ssr del navegador (createClient de
// '@/lib/supabase/client') — nunca importa @supabase/supabase-js directo.
//
// La RLS del bucket (migración 20260616140000) es la barrera dura: un usuario
// solo puede escribir en covers/<uid>/…; aquí solo construimos el path y damos
// errores claros al usuario.

export const COVERS_BUCKET = 'covers'

// Formatos aceptados como cover (los que next/image sirve bien y el diseño usa).
export const ACCEPTED_COVER_TYPES = ['image/png', 'image/jpeg', 'image/webp'] as const
export type AcceptedCoverType = (typeof ACCEPTED_COVER_TYPES)[number]

// Límite por archivo (el bucket admite hasta 50MiB, pero un cover no necesita
// tanto; un límite bajo protege el ancho de banda y el render).
export const MAX_COVER_BYTES = 5 * 1024 * 1024 // 5 MB

// El atributo accept del <input type=file> y del feedback de error: extensiones
// legibles derivadas de los MIME aceptados.
export const COVER_ACCEPT_ATTR = ACCEPTED_COVER_TYPES.join(',')

// Clave de error i18n (feature 57): la validación/subida del cover es PURA y
// locale-agnóstica — devuelve una clave (no un string traducido) que el
// CoverImagePicker resuelve con useTranslations('forms.write.coverPicker'). Así
// el mensaje vive en messages/{es,en}.json (cero copy hardcodeado en el lib).
export type CoverErrorKey =
  | 'errorInvalidType'
  | 'errorTooLarge'
  | 'errorEmpty'
  | 'errorUploadFailed'

export type CoverValidation =
  | { ok: true }
  | { ok: false, error: CoverErrorKey }

function isAcceptedType (type: string): type is AcceptedCoverType {
  return (ACCEPTED_COVER_TYPES as readonly string[]).includes(type)
}

// Valida un archivo elegido (drag o browse) ANTES de subirlo. Devuelve una clave
// de error i18n (el componente la traduce inline), no un stack trace.
export function validateCoverFile (file: { type: string, size: number }): CoverValidation {
  if (!isAcceptedType(file.type)) {
    return { ok: false, error: 'errorInvalidType' }
  }
  if (file.size > MAX_COVER_BYTES) {
    return { ok: false, error: 'errorTooLarge' }
  }
  if (file.size === 0) {
    return { ok: false, error: 'errorEmpty' }
  }
  return { ok: true }
}

// Extensión a partir del MIME aceptado (no del nombre original, que puede mentir).
function extensionFor (type: AcceptedCoverType): string {
  if (type === 'image/png') return 'png'
  if (type === 'image/webp') return 'webp'
  return 'jpg'
}

// Path único dentro de la carpeta del usuario: covers/<uid>/<slug>-<rand>.<ext>.
// El primer segmento (<uid>) es lo que la RLS del bucket exige que sea el dueño.
// El sufijo aleatorio evita colisiones entre subidas con el mismo nombre.
export function buildCoverPath (
  uid: string,
  originalName: string,
  type: AcceptedCoverType
): string {
  const base = originalName.replace(/\.[^.]+$/, '')
  const stem = slugify(base) === '' ? 'cover' : slugify(base)
  const rand = Math.random().toString(36).slice(2, 8)
  return `${uid}/${stem}-${rand}.${extensionFor(type)}`
}

export type CoverUploadResult =
  | { ok: true, publicUrl: string }
  | { ok: false, error: CoverErrorKey }

// Sube el archivo al bucket y devuelve su URL pública. La validación se hace
// aquí también (defensa: la firma acepta cualquier File) para no subir basura.
export async function uploadCover (
  supabase: TypedSupabaseClient,
  uid: string,
  file: File
): Promise<CoverUploadResult> {
  const valid = validateCoverFile(file)
  if (!valid.ok) return valid

  const path = buildCoverPath(uid, file.name, file.type as AcceptedCoverType)
  const { error } = await supabase.storage
    .from(COVERS_BUCKET)
    .upload(path, file, { cacheControl: '3600', contentType: file.type, upsert: false })
  if (error !== null) {
    return { ok: false, error: 'errorUploadFailed' }
  }

  const { data } = supabase.storage.from(COVERS_BUCKET).getPublicUrl(path)
  return { ok: true, publicUrl: data.publicUrl }
}
