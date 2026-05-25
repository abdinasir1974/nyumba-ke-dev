import type { Metadata } from 'next'
import { DM_Sans, Fraunces } from 'next/font/google'
import { Toaster } from 'react-hot-toast'
import { Header } from '@/components/layout/Header'
import { Footer } from '@/components/layout/Footer'
import { createClient } from '@/lib/supabase/server'
import './globals.css'

const dmSans = DM_Sans({
  subsets: ['latin'],
  variable: '--font-dm-sans',
  display: 'swap',
})

const fraunces = Fraunces({
  subsets: ['latin'],
  variable: '--font-fraunces',
  display: 'swap',
  style: ['normal', 'italic'],
})

export const metadata: Metadata = {
  title: {
    default: 'Nyumba.ke – Kenya Real Estate',
    template: '%s | Nyumba.ke',
  },
  description: "Kenya's leading property marketplace. Buy, sell, and rent homes, apartments, and land across all 47 counties. M-Pesa payments. Swahili supported.",
  keywords: ['Kenya real estate', 'property Kenya', 'homes for sale Nairobi', 'apartments to rent Kenya', 'Nyumba Kenya'],
  authors: [{ name: 'Nyumba.ke' }],
  openGraph: {
    type:      'website',
    locale:    'en_KE',
    url:       'https://nyumba.ke',
    siteName:  'Nyumba.ke',
    title:     'Nyumba.ke – Kenya Real Estate',
    description: "Kenya's leading property marketplace.",
  },
  twitter: {
    card: 'summary_large_image',
    site: '@nyumba_ke',
  },
  metadataBase: new URL(process.env.NEXT_PUBLIC_APP_URL ?? 'https://nyumba.ke'),
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  return (
    <html lang="en" className={`${dmSans.variable} ${fraunces.variable}`}>
      <body className="flex min-h-screen flex-col bg-[#FAFAF7] text-[#1C1917] antialiased">
        <Header user={user} />
        <main className="flex-1">{children}</main>
        <Footer />
        <Toaster
          position="top-right"
          toastOptions={{
            className: 'text-sm font-medium',
            success: { iconTheme: { primary: '#15803d', secondary: '#fff' } },
            error:   { iconTheme: { primary: '#df2a2a', secondary: '#fff' } },
          }}
        />
      </body>
    </html>
  )
}
