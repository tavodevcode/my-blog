// El frame Write Post (Mkyd0) NO lleva Top Nav ni Footer: trae su propio
// Editor Bar (lo renderiza WriteEditor). Este grupo deja pasar solo el
// contenido, igual que (auth); por eso /write no vive en (main).
export default function EditorLayout ({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return <>{children}</>
}
