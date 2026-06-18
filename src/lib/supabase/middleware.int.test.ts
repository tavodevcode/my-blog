import {
  combineChunks,
  createChunks,
  createServerClient,
  stringFromBase64URL,
  stringToBase64URL,
} from '@supabase/ssr'
import { NextRequest } from 'next/server'
import { describe, expect, it } from 'vitest'

import type { Database } from './database.types'
import {
  SEED_USER_PASSWORD,
  SUPABASE_PUBLISHABLE_KEY,
  SUPABASE_URL,
} from './int-test-helpers'
import { updateSession } from './middleware'

// Integración real del middleware contra el stack local, sin mocks:
// las cookies de sesión las genera la propia @supabase/ssr (con un cookie
// jar en memoria), así el test no depende del formato interno de la librería.

const BASE64_PREFIX = 'base64-'

interface StoredSession {
  access_token: string
  refresh_token: string
  expires_at: number
  [key: string]: unknown
}

type CookieJar = Map<string, string>

// Cliente @supabase/ssr cuyo almacenamiento es un Map en memoria: al hacer
// sign-in deja en el jar las cookies con el formato exacto del middleware.
function createJarClient (jar: CookieJar) {
  return createServerClient<Database>(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
    cookies: {
      getAll () {
        return [...jar].map(([name, value]) => ({ name, value }))
      },
      setAll (cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) => {
          if (value === '') jar.delete(name)
          else jar.set(name, value)
        })
      },
    },
  })
}

async function signInJar (email: string): Promise<CookieJar> {
  const jar: CookieJar = new Map()
  const client = createJarClient(jar)
  const { error } = await client.auth.signInWithPassword({
    email,
    password: SEED_USER_PASSWORD,
  })
  if (error) throw new Error(`Sign-in de ${email} falló: ${error.message}`)
  return jar
}

// Nombre base de la cookie de sesión (sin sufijo .N de chunking).
function findAuthBaseKey (jar: CookieJar): string {
  const baseKey = [...jar.keys()]
    .map((name) => name.replace(/\.\d+$/, ''))
    .find((name) => name.endsWith('-auth-token'))
  if (!baseKey) throw new Error('El jar no contiene cookie de sesión')
  return baseKey
}

async function readSession (jar: CookieJar, baseKey: string): Promise<StoredSession> {
  const raw = await combineChunks(baseKey, (name) => jar.get(name) ?? null)
  if (!raw) throw new Error(`No hay sesión bajo ${baseKey}`)
  const json = raw.startsWith(BASE64_PREFIX)
    ? stringFromBase64URL(raw.slice(BASE64_PREFIX.length))
    : raw
  return JSON.parse(json) as StoredSession
}

function writeSession (jar: CookieJar, baseKey: string, session: StoredSession): void {
  for (const name of [...jar.keys()]) {
    if (name === baseKey || name.startsWith(`${baseKey}.`)) jar.delete(name)
  }
  const encoded = BASE64_PREFIX + stringToBase64URL(JSON.stringify(session))
  for (const chunk of createChunks(baseKey, encoded)) {
    jar.set(chunk.name, chunk.value)
  }
}

function requestWithCookies (jar: CookieJar, url = 'http://localhost:3000/'): NextRequest {
  const request = new NextRequest(url)
  for (const [name, value] of jar) {
    request.cookies.set(name, value)
  }
  return request
}

describe('updateSession (middleware @supabase/ssr)', () => {
  it('deja pasar una ruta pública sin sesión y no escribe ninguna cookie', async () => {
    const request = new NextRequest('http://localhost:3000/')
    const response = await updateSession(request)

    expect(response.status).toBe(200)
    const authCookies = response.cookies
      .getAll()
      .filter((cookie) => cookie.name.startsWith('sb-'))
    expect(authCookies).toEqual([])
  })

  it('mantiene una sesión vigente sin cerrarla ni romper la request', async () => {
    const jar = await signInJar('sara.lowe@gusblog.dev')
    const baseKey = findAuthBaseKey(jar)

    const response = await updateSession(requestWithCookies(jar))

    expect(response.status).toBe(200)
    // si reescribe la cookie de sesión, nunca debe ser un borrado
    for (const cookie of response.cookies.getAll()) {
      if (cookie.name.startsWith(baseKey)) {
        expect(cookie.value).not.toBe('')
      }
    }
  })

  // i18n (feature 56): el proxy compone next-intl PRIMERO, así que updateSession
  // recibe paths YA prefijados (/es/dashboard). Des-prefija para comparar contra
  // PROTECTED_PREFIXES/AUTH_ROUTES y re-prefija los redirects con el MISMO locale.
  it('sin sesión, las rutas protegidas redirigen a /<locale>/signin (antes del 404)', async () => {
    for (const path of ['/es/write', '/es/library', '/es/dashboard', '/es/settings', '/es/settings/profile']) {
      const response = await updateSession(new NextRequest(`http://localhost:3000${path}`))
      expect(response.status).toBe(307)
      expect(response.headers.get('location')).toBe('http://localhost:3000/es/signin')
    }
  })

  it('conserva el locale en el redirect: /en/dashboard → /en/signin', async () => {
    const response = await updateSession(new NextRequest('http://localhost:3000/en/dashboard'))
    expect(response.status).toBe(307)
    expect(response.headers.get('location')).toBe('http://localhost:3000/en/signin')
  })

  it('con sesión, una ruta protegida prefijada pasa sin redirección', async () => {
    const jar = await signInJar('sara.lowe@gusblog.dev')
    const response = await updateSession(requestWithCookies(jar, 'http://localhost:3000/es/write'))
    expect(response.status).toBe(200)
  })

  it('con sesión, /<locale>/signin y /<locale>/signup redirigen a /<locale>', async () => {
    const jar = await signInJar('sara.lowe@gusblog.dev')
    for (const path of ['/es/signin', '/es/signup']) {
      const response = await updateSession(requestWithCookies(jar, `http://localhost:3000${path}`))
      expect(response.status).toBe(307)
      expect(response.headers.get('location')).toBe('http://localhost:3000/es')
    }
  })

  it('sin sesión, /<locale>/signin y /<locale>/signup pasan limpios', async () => {
    for (const path of ['/es/signin', '/es/signup']) {
      const response = await updateSession(new NextRequest(`http://localhost:3000${path}`))
      expect(response.status).toBe(200)
    }
  })

  it('refresca una sesión caducada y escribe la renovada en la respuesta', async () => {
    const jar = await signInJar('sara.lowe@gusblog.dev')
    const baseKey = findAuthBaseKey(jar)
    const original = await readSession(jar, baseKey)

    // simula el paso del tiempo: el access token figura como caducado,
    // el refresh token sigue siendo válido
    writeSession(jar, baseKey, {
      ...original,
      expires_at: Math.floor(Date.now() / 1000) - 60,
    })

    const response = await updateSession(requestWithCookies(jar))
    expect(response.status).toBe(200)

    const responseJar: CookieJar = new Map(
      response.cookies
        .getAll()
        .filter((cookie) => cookie.value !== '')
        .map((cookie) => [cookie.name, cookie.value])
    )
    const refreshed = await readSession(responseJar, baseKey)

    expect(refreshed.access_token).not.toBe(original.access_token)
    expect(refreshed.expires_at).toBeGreaterThan(Math.floor(Date.now() / 1000))
  })
})
