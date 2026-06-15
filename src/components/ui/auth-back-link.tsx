import { ArrowLeft } from 'lucide-react'
import { TransitionLink } from '@/components/ui/transition-link'

// Back Row de las pantallas de reset (BBocL/c7b1zI): arrow-left 14
// accent-primary + "Back to sign in" Inter 14/500 accent-primary, gap 6.

export function AuthBackLink () {
  return (
    <TransitionLink
      href='/signin'
      className='flex items-center gap-1.5 font-body text-sm font-medium text-accent-text'
    >
      <ArrowLeft aria-hidden='true' className='h-3.5 w-3.5' />
      Back to sign in
    </TransitionLink>
  )
}
