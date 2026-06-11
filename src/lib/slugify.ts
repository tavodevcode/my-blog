// Slug URL-safe a partir de un título (feature 10): minúsculas, sin
// acentos/diacríticos, separadores colapsados a un solo guión y sin guiones
// en los extremos. Util pura; la UNICIDAD del slug no es cosa suya: la
// resuelve el server action de publicación sufijando contra la DB.

export function slugify (input: string): string {
  return input
    // NFKD separa letra + diacrítico; el rango U+0300-U+036F los elimina.
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    // Todo lo que no sea [a-z0-9] es separador (espacios, signos, emoji…).
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}
