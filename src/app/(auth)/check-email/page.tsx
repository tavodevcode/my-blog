import type { Metadata } from 'next'
import { AuthBackLink } from '@/components/ui/auth-back-link'
import { AuthFormPanel } from '@/components/ui/auth-form-panel'
import { AuthIllustrationPanel } from '@/components/ui/auth-illustration-panel'
import { AuthMailMark } from '@/components/ui/auth-mail-mark'
import { ResendEmailForm } from '@/components/ui/resend-email-form'

// Pantalla Check Your Email, fiel al frame c7b1zI (1440×900): Mail Mark 64
// como badge entre el logo y el heading, subtítulo con el email REAL del
// solicitante (query param ?email=) y Resend email 145×42 que reenvía de
// verdad. Sin email en la URL (visita directa) el copy es genérico y no hay
// resend — no habría a quién reenviar (decisión en
// progress/impl_auth_reset_password.md).
// Referencia visual: progress/design-refs/c7b1zI.jpeg.

export const metadata: Metadata = {
  title: 'Check your inbox — gusblog',
  description: 'We sent you a password reset link. It expires in 24 hours.',
}

interface CheckEmailPageProps {
  searchParams: Promise<{ email?: string }>
}

export default async function CheckEmailPage ({ searchParams }: CheckEmailPageProps) {
  const params = await searchParams
  const email = typeof params.email === 'string' && params.email !== '' ? params.email : null

  const subheading = email !== null
    ? `We sent a reset link to ${email}. It expires in 24 hours.`
    : 'We sent a reset link to your email address. It expires in 24 hours.'

  return (
    <main className='flex min-h-dvh w-full'>
      <AuthIllustrationPanel
        quote='“The mail always arrives, eventually.”'
        caption='— The gusblog field guide, page five'
      />
      <AuthFormPanel
        heading='Check your inbox'
        subheading={subheading}
        badge={<AuthMailMark />}
        legal={'Didn\'t get it? Check your spam folder, or try another email address.'}
      >
        {email !== null && <ResendEmailForm email={email} />}
        <AuthBackLink />
      </AuthFormPanel>
    </main>
  )
}
