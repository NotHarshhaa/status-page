import type { Metadata } from 'next'
import { Google_Sans_Code, Google_Sans_Flex } from 'next/font/google'
import Image from 'next/image'
import Link from 'next/link'
import { History as HistoryIcon } from 'lucide-react'
import { Analytics } from '@vercel/analytics/next'
import { ThemeProvider } from '@/components/theme-provider'
import { ThemeToggle } from '@/components/theme-toggle'
import { STATUS_URL } from '@/lib/sites'
import { cn } from '@/lib/utils'
import './globals.css'

const googleSans = Google_Sans_Flex({
  subsets: ['latin'],
  axes: ['ROND'],
  variable: '--font-google-sans',
  display: 'swap',
  // Next.js has no metrics for this font yet, and warns on every request without this.
  adjustFontFallback: false
})

const googleCode = Google_Sans_Code({
  subsets: ['latin'],
  variable: '--font-google-code',
  display: 'swap',
  // Next.js has no metrics for this font yet, and warns on every request without this.
  adjustFontFallback: false
})

const FOOTER_LINKS = [
  { href: '/feed.xml', label: 'Incident feed' },
  { href: '/api/status', label: 'Data as JSON' },
  { href: 'https://github.com/NotHarshhaa/status-page', label: 'Source code' },
  { href: 'https://harshhaareddy.com', label: 'Portfolio' }
]

const title = 'Status | Harshhaa Vardhan Reddy'
const description = 'Uptime, speed and deployments for harshhaareddy.com and its sites, checked around the clock.'

export const metadata: Metadata = {
  metadataBase: new URL(STATUS_URL),
  title,
  description,
  alternates: { canonical: '/', types: { 'application/atom+xml': '/feed.xml' } },
  openGraph: { title, description, url: '/', siteName: 'Status', type: 'website' },
  twitter: { card: 'summary_large_image', title, description },
  icons: {
    icon: [{ url: '/favicon.ico' }, { url: '/favicon-32x32.png', sizes: '32x32', type: 'image/png' }],
    apple: '/apple-touch-icon.png'
  }
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      className={cn('font-sans motion-safe:scroll-smooth', googleSans.variable, googleCode.variable)}
      data-scroll-behavior="smooth"
      suppressHydrationWarning
    >
      <body className="min-h-screen">
        <ThemeProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange>
          <header className="sticky top-0 z-50 bg-background">
            <div className="site-shell flex h-16 items-center justify-between gap-4">
              <Link href="/" className="flex min-h-11 items-center gap-2.5 font-heading text-lg font-semibold">
                <Image src="/logo.svg" alt="" width={28} height={28} priority className="size-7" />
                Harshhaa status
              </Link>
              <div className="flex items-center gap-3 sm:gap-5">
                <Link
                  href="/history"
                  className="inline-flex min-h-11 items-center gap-2 rounded-full px-3 font-medium state-layer"
                >
                  <HistoryIcon aria-hidden className="size-5" />
                  <span className="max-sm:sr-only">History</span>
                </Link>
                <ThemeToggle />
              </div>
            </div>
          </header>
          <main className="site-shell pt-2 pb-14">{children}</main>
          <footer className="site-shell">
            <div className="flex flex-wrap items-center justify-between gap-x-8 gap-y-2 border-t border-border py-6 text-muted-foreground">
              <p>Sites are checked about every 10 minutes from GitHub, and live when you open this page.</p>
              <ul className="flex flex-wrap gap-x-5">
                {FOOTER_LINKS.map(({ href, label }) => (
                  <li key={href}>
                    <a href={href} className="inline-flex min-h-11 items-center hover:text-foreground hover:underline">
                      {label}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          </footer>
        </ThemeProvider>
        <Analytics />
      </body>
    </html>
  )
}
