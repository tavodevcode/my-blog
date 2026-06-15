// Renderiza un bloque <script type="application/ld+json"> a partir de un
// objeto controlado. El contenido es JSON serializado (no HTML del usuario);
// escapamos `<` a su forma unicode para que una cadena que contenga `</script>`
// no pueda cerrar el tag e inyectar markup. Es la práctica recomendada para
// JSON-LD en React (dangerouslySetInnerHTML sobre JSON.stringify saneado).
export function JsonLd ({ data }: { data: object }) {
  const json = JSON.stringify(data).replace(/</g, '\\u003c')

  return (
    <script
      type='application/ld+json'
      dangerouslySetInnerHTML={{ __html: json }}
    />
  )
}
