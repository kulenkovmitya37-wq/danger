import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: 'Danger — Neon Messenger',
  description: 'Real-time messenger with neon vibes',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="h-full">
      <body className="h-full bg-mesh">{children}</body>
    </html>
  )
}
