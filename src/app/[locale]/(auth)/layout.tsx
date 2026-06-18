// Las 5 pantallas de auth del diseño (Sign In WLzu1, Create Account c5vZ7X,
// Reset Password BBocL, Check Your Email c7b1zI, New Password r4RbTx) NO
// llevan Top Nav ni Footer: este grupo renderiza solo el contenido. Las
// rutas reales (/signin, /signup, …) llegan en las features 8 y 9.
export default function AuthLayout ({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return <>{children}</>
}
