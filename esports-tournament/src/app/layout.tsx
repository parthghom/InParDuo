import './globals.css'
import type { Metadata } from 'next'
import { Inter } from 'next/font/google'
import ClientLayout from '@/components/ClientLayout'

const inter = Inter({ subsets: ['latin'] })

export const metadata: Metadata = {
  title: 'Esports Points Table',
  description: 'Manage your tournaments like a pro',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en">
      <body className={inter.className}>
        {/* Ye component Client aur Sidebar ko handle karega */}
        <ClientLayout>
          {children}
        </ClientLayout>
      </body>
    </html>
  )
}