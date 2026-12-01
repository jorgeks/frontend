import type { Metadata } from 'next'
import localFont from 'next/font/local'
import './globals.css'
import { Toaster } from "@/components/ui/toaster"
import { Toaster as Sonner } from "@/components/ui/sonner"
import { TooltipProvider } from "@/components/ui/tooltip"
import { Providers } from './providers'
import { StructuredData } from '@/components/StructuredData'

// Self-hosted so the production build never depends on a font CDN being
// reachable at build time. Inter Tight (OFL) for text and headings: the
// closest free match to the neo-grotesk used by Devin's marketing site, and
// the tight cut of the Inter their app UI uses. Geist Mono for code.
const sans = localFont({
  src: './fonts/InterTight-Variable.woff2',
  weight: '100 900',
  style: 'normal',
  display: 'swap',
  variable: '--font-sans',
  fallback: ['-apple-system', 'BlinkMacSystemFont', 'ui-sans-serif', 'system-ui', 'sans-serif'],
})

const mono = localFont({
  src: './fonts/GeistMono-Variable.woff2',
  weight: '100 900',
  style: 'normal',
  display: 'swap',
  variable: '--font-mono',
  fallback: ['ui-monospace', 'SFMono-Regular', 'Menlo', 'monospace'],
})

// Instrument Serif italic (OFL): one accent word in the hero headline.
const serif = localFont({
  src: './fonts/InstrumentSerif-Italic.ttf',
  weight: '400',
  style: 'italic',
  display: 'swap',
  variable: '--font-serif',
  fallback: ['ui-serif', 'Georgia', 'serif'],
})

export const metadata: Metadata = {
  title: 'ConFuse - Context Layer for coding agents',
  description: 'ConFuse is the Context Layer for coding agents — connecting repositories, documentation, conversations, and logs so every answer is grounded in what your team actually knows.',
  openGraph: {
    title: 'ConFuse - Context Layer for coding agents',
    description: 'ConFuse is the Context Layer for coding agents — connecting repositories, documentation, conversations, and logs so every answer is grounded in what your team actually knows.',
    type: 'website',
    url: 'https://www.confuse.site',
    siteName: 'ConFuse',
  },
  icons: {
    icon: [
      { url: '/favicon.svg', type: 'image/svg+xml' },
      { url: '/favicon.ico', sizes: '48x48' },
    ],
    shortcut: '/favicon.ico',
    apple: '/brand/icon-180.png',
  },
  manifest: '/manifest.json',
  metadataBase: new URL('https://www.confuse.site'),
  alternates: {
    canonical: '/',
  },
  robots: {
    index: true,
    follow: true,
  },
}

export const viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#FFFFFF' },
    { media: '(prefers-color-scheme: dark)', color: '#141314' },
  ],
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <StructuredData />
      </head>
      <body className={`${sans.variable} ${mono.variable} ${serif.variable} ${sans.className}`}>
        <Providers>
          <TooltipProvider>
            <Toaster />
            <Sonner />
            {children}
          </TooltipProvider>
        </Providers>
      </body>
    </html>
  )
}