// Root layout (feature 56): con i18n el <html>/<body> dependen del locale, así
// que viven en src/app/[locale]/layout.tsx. Next permite que el layout raíz sea
// un passthrough que solo retorna children; el <html> lo aporta [locale]/layout.
export default function RootLayout ({ children }: { children: React.ReactNode }) {
  return children
}
