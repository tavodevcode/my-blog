import { beforeAll, describe, expect, it } from 'vitest'

import { createAnonClient, signInAs, type TestClient } from './int-test-helpers'

// Verifica las políticas RLS contra el stack local, sin mocks:
//   * anon solo lee posts published (los drafts son invisibles)
//   * insert/update/delete de posts solo del dueño
//   * bookmarks privados por usuario
// 'el-rio-recuerda' es de mayalinde; 'borrador-poemas-del-puerto' es draft de junokade.

describe('RLS', () => {
  const anon = createAnonClient()
  let maya: TestClient
  let elias: TestClient
  let juno: TestClient

  beforeAll(async () => {
    maya = await signInAs('maya.linde@gusblog.dev')
    elias = await signInAs('elias.vera@gusblog.dev')
    juno = await signInAs('juno.kade@gusblog.dev')
  })

  describe('lectura como anon', () => {
    it('no devuelve ningún post draft', async () => {
      const { data, error } = await anon
        .from('posts')
        .select('slug, status')
        .eq('status', 'draft')
      expect(error).toBeNull()
      expect(data).toEqual([])
    })

    it('todo post visible está published', async () => {
      const { data, error } = await anon.from('posts').select('status')
      expect(error).toBeNull()
      const posts = data ?? []
      expect(posts.length).toBeGreaterThan(0)
      for (const post of posts) {
        expect(post.status).toBe('published')
      }
    })

    it('no ve los bookmarks de nadie (son privados)', async () => {
      const { data, error } = await anon.from('bookmarks').select('post_id')
      expect(error).toBeNull()
      expect(data).toEqual([])
    })

    it('no puede insertar posts', async () => {
      const { error } = await anon.from('posts').insert({
        // author_id de mayalinde en el seed
        author_id: '11111111-1111-4111-a111-111111111111',
        title: 'Intruso',
        slug: 'post-intruso-anon',
        content: 'No debería entrar.',
      })
      expect(error).not.toBeNull()
    })
  })

  describe('drafts del autor', () => {
    it('el autor sí ve sus propios drafts', async () => {
      const { data: userData } = await juno.auth.getUser()
      const junoId = userData.user?.id
      expect(junoId).toBeTruthy()

      const { data, error } = await juno
        .from('posts')
        .select('slug, status, author_id')
        .eq('status', 'draft')
      expect(error).toBeNull()
      const drafts = data ?? []
      expect(drafts.map((d) => d.slug)).toContain('borrador-poemas-del-puerto')
      for (const draft of drafts) {
        expect(draft.author_id).toBe(junoId)
      }
    })

    it('los drafts ajenos siguen invisibles para otro usuario autenticado', async () => {
      const { data, error } = await elias
        .from('posts')
        .select('slug')
        .eq('slug', 'borrador-poemas-del-puerto')
      expect(error).toBeNull()
      expect(data).toEqual([])
    })
  })

  describe('escrituras sobre posts ajenos', () => {
    it('update de un post ajeno no afecta ninguna fila', async () => {
      const { data, error } = await elias
        .from('posts')
        .update({ excerpt: 'hackeado' })
        .eq('slug', 'el-rio-recuerda')
        .select('slug')
      expect(error).toBeNull()
      expect(data).toEqual([])

      // el post sigue intacto visto desde fuera
      const { data: intact } = await anon
        .from('posts')
        .select('excerpt')
        .eq('slug', 'el-rio-recuerda')
        .single()
      expect(intact?.excerpt).not.toBe('hackeado')
    })

    it('delete de un post ajeno no afecta ninguna fila', async () => {
      const { data, error } = await elias
        .from('posts')
        .delete()
        .eq('slug', 'el-rio-recuerda')
        .select('slug')
      expect(error).toBeNull()
      expect(data).toEqual([])

      const { data: stillThere } = await anon
        .from('posts')
        .select('slug')
        .eq('slug', 'el-rio-recuerda')
        .single()
      expect(stillThere?.slug).toBe('el-rio-recuerda')
    })
  })

  describe('escrituras del dueño', () => {
    it('el dueño puede crear, actualizar y borrar su propio post', async () => {
      const { data: userData } = await maya.auth.getUser()
      const mayaId = userData.user?.id
      if (!mayaId) throw new Error('Sesión de maya sin user id')

      const slug = `rls-test-${Date.now()}`
      const { data: created, error: insertError } = await maya
        .from('posts')
        .insert({
          author_id: mayaId,
          title: 'Post temporal de test RLS',
          slug,
          content: 'Contenido temporal. Se borra al final del test.',
        })
        .select('id, status')
        .single()
      expect(insertError).toBeNull()
      if (!created) throw new Error('El insert no devolvió el post creado')
      expect(created.status).toBe('draft')

      const { data: updated, error: updateError } = await maya
        .from('posts')
        .update({ excerpt: 'Excerpt actualizado por su dueño' })
        .eq('id', created.id)
        .select('excerpt')
        .single()
      expect(updateError).toBeNull()
      expect(updated?.excerpt).toBe('Excerpt actualizado por su dueño')

      const { data: deleted, error: deleteError } = await maya
        .from('posts')
        .delete()
        .eq('id', created.id)
        .select('id')
      expect(deleteError).toBeNull()
      expect(deleted).toHaveLength(1)
    })

    it('un usuario no puede crear posts a nombre de otro', async () => {
      const { error } = await elias.from('posts').insert({
        // author_id de mayalinde, pero la sesión es de elias
        author_id: '11111111-1111-4111-a111-111111111111',
        title: 'Suplantación',
        slug: `rls-suplantacion-${Date.now()}`,
        content: 'No debería entrar.',
      })
      expect(error).not.toBeNull()
    })
  })

  describe('bookmarks privados', () => {
    it('cada usuario solo ve sus propios bookmarks', async () => {
      const { data: userData } = await maya.auth.getUser()
      const mayaId = userData.user?.id

      const { data, error } = await maya.from('bookmarks').select('user_id')
      expect(error).toBeNull()
      const bookmarks = data ?? []
      expect(bookmarks.length).toBeGreaterThanOrEqual(1)
      for (const bookmark of bookmarks) {
        expect(bookmark.user_id).toBe(mayaId)
      }
    })
  })
})
