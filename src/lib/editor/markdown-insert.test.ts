import { describe, expect, it } from 'vitest'

import {
  applyCommand,
  insertImage,
  insertLink,
  prefixLines,
  wrapCodeBlock,
  wrapSelection,
} from './markdown-insert'

describe('wrapSelection', () => {
  it('envuelve la selección y la deja seleccionada sin los marcadores', () => {
    const result = wrapSelection('hola mundo', 0, 4, '**', '**')
    expect(result.value).toBe('**hola** mundo')
    // La selección sigue cubriendo 'hola', desplazada por el marcador inicial.
    expect(result.value.slice(result.selectionStart, result.selectionEnd)).toBe('hola')
  })

  it('sin selección inserta los marcadores y deja el caret entre ellos', () => {
    const result = wrapSelection('', 0, 0, '**', '**')
    expect(result.value).toBe('****')
    expect(result.selectionStart).toBe(2)
    expect(result.selectionEnd).toBe(2)
  })

  it('cursiva con un solo asterisco respeta la selección a media cadena', () => {
    const result = wrapSelection('un dos tres', 3, 6, '*', '*')
    expect(result.value).toBe('un *dos* tres')
    expect(result.value.slice(result.selectionStart, result.selectionEnd)).toBe('dos')
  })

  it('código inline envuelve en backticks', () => {
    const result = wrapSelection('x = 1', 0, 5, '`', '`')
    expect(result.value).toBe('`x = 1`')
  })
})

describe('prefixLines', () => {
  it('prefija una sola línea (cita)', () => {
    const result = prefixLines('una cita', 0, 8, '> ')
    expect(result.value).toBe('> una cita')
    expect(result.value.slice(result.selectionStart, result.selectionEnd)).toBe('> una cita')
  })

  it('prefija cada línea de una selección multilínea (lista)', () => {
    const value = 'uno\ndos\ntres'
    const result = prefixLines(value, 0, value.length, '- ')
    expect(result.value).toBe('- uno\n- dos\n- tres')
  })

  it('expande al inicio de línea aunque el caret empiece a media línea', () => {
    // Caret dentro de 'mundo' (índice 8): el prefijo cae al inicio de la línea.
    const result = prefixLines('hola mundo', 8, 8, '- ')
    expect(result.value).toBe('- hola mundo')
  })

  it('prefija solo las líneas tocadas por la selección', () => {
    const value = 'cabecera\nuno\ndos\npie'
    // Selección que cubre 'uno\ndos' (índices 9..16).
    const result = prefixLines(value, 9, 16, '> ')
    expect(result.value).toBe('cabecera\n> uno\n> dos\npie')
  })
})

describe('wrapCodeBlock', () => {
  it('envuelve la selección en un fence en líneas propias', () => {
    const result = wrapCodeBlock('const x = 1', 0, 11)
    expect(result.value).toBe('```\nconst x = 1\n```')
    expect(result.value.slice(result.selectionStart, result.selectionEnd)).toBe('const x = 1')
  })

  it('sin selección abre un bloque vacío con el caret dentro', () => {
    const result = wrapCodeBlock('', 0, 0)
    expect(result.value).toBe('```\n\n```')
    expect(result.value.slice(0, result.selectionStart)).toBe('```\n')
  })

  it('añade un salto antes si el texto previo no termina en línea nueva', () => {
    const result = wrapCodeBlock('texto', 5, 5)
    expect(result.value.startsWith('texto\n```\n')).toBe(true)
  })
})

describe('insertLink', () => {
  it('usa la selección como texto visible y selecciona el placeholder url', () => {
    const result = insertLink('ver gusblog aquí', 4, 11)
    expect(result.value).toBe('ver [gusblog](url) aquí')
    expect(result.value.slice(result.selectionStart, result.selectionEnd)).toBe('url')
  })

  it('sin selección inserta un placeholder de texto', () => {
    const result = insertLink('', 0, 0)
    expect(result.value).toBe('[link text](url)')
    expect(result.value.slice(result.selectionStart, result.selectionEnd)).toBe('url')
  })
})

describe('insertImage', () => {
  it('usa la selección como alt y selecciona el placeholder url', () => {
    const result = insertImage('faro', 0, 4)
    expect(result.value).toBe('![faro](url)')
    expect(result.value.slice(result.selectionStart, result.selectionEnd)).toBe('url')
  })

  it('sin selección inserta un alt placeholder', () => {
    const result = insertImage('', 0, 0)
    expect(result.value).toBe('![alt text](url)')
  })
})

describe('applyCommand', () => {
  it('mapea cada comando a su markdown', () => {
    expect(applyCommand('bold', 'x', 0, 1).value).toBe('**x**')
    expect(applyCommand('italic', 'x', 0, 1).value).toBe('*x*')
    expect(applyCommand('codeInline', 'x', 0, 1).value).toBe('`x`')
    expect(applyCommand('quote', 'x', 0, 1).value).toBe('> x')
    expect(applyCommand('list', 'x', 0, 1).value).toBe('- x')
    expect(applyCommand('link', 'x', 0, 1).value).toBe('[x](url)')
    expect(applyCommand('image', 'x', 0, 1).value).toBe('![x](url)')
    expect(applyCommand('codeBlock', 'x', 0, 1).value).toBe('```\nx\n```')
  })
})
