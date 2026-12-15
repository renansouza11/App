import type { Metadata, Viewport } from 'next'
import { Fraunces, Inter } from 'next/font/google'
import { Toaster } from 'sonner'
import './globals.css'

const fraunces = Fraunces({
  subsets: ['latin'],
  display: 'swap',
  variable: '--font-fraunces',
  axes: ['SOFT', 'WONK', 'opsz'],
})

const inter = Inter({
  subsets: ['latin'],
  display: 'swap',
  variable: '--font-inter',
  weight: ['400', '500', '600'],
})

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000'),
  title: {
    default: 'SELAH — Cultive sua fé. Fortaleça sua família.',
    template: '%s · SELAH',
  },
  description:
    'Uma experiência diária de devocionais, oração e aprendizado bíblico para aproximar sua família de Deus.',
  openGraph: {
    type: 'website',
    locale: 'pt_BR',
    siteName: 'SELAH',
    title: 'SELAH — Cultive sua fé. Fortaleça sua família.',
    description: 'Devocionais, jornadas espirituais e experiências em família. Todos os dias.',
  },
  robots: { index: true, follow: true },
}

export const viewport: Viewport = {
  themeColor: '#233D32',
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR" className={`${fraunces.variable} ${inter.variable}`} suppressHydrationWarning>
      <body>
        <a
          href="#conteudo"
          className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-[100] focus:rounded-full focus:bg-forest focus:px-5 focus:py-3 focus:text-sm focus:text-cream"
        >
          Pular para o conteúdo
        </a>
        {children}
        <Toaster
          position="top-center"
          toastOptions={{
            classNames: {
              toast: 'rounded-xl border border-border bg-card text-forest shadow-lifted font-sans',
              description: 'text-muted-foreground',
            },
          }}
        />
      </body>
    </html>
  )
}
