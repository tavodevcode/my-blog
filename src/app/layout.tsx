import type { Metadata } from 'next'
import { Geist, Inter, Playfair_Display as PlayfairDisplay } from 'next/font/google'
import './globals.css'

const playfairDisplay = PlayfairDisplay({
  subsets: ['latin'],
  variable: '--font-playfair-display',
})

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
})

const geist = Geist({
  subsets: ['latin'],
  variable: '--font-geist',
})

export const metadata: Metadata = {
  title: 'gusblog',
  description: 'A quiet corner of the internet where writers share essays, field notes and small wonders.',
}

export default function RootLayout ({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang='en' className={`${playfairDisplay.variable} ${inter.variable} ${geist.variable}`}>
      <body>{children}</body>
    </html>
  )
}
