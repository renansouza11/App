import type { Metadata, Viewport } from 'next'
import { Inter, Plus_Jakarta_Sans } from 'next/font/google'
import { Toaster } from 'sonner'
import { MotionProvider } from '@/components/motion/motion-provider'
import './globals.css'

/* Display geométrica e moderna — títulos, números e rótulos de destaque. */
const display = Plus_Jakarta_Sans({
  subsets: ['latin'],
  display: 'swap',
  variable: '--font-display',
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
  themeColor: '#E8E4E1',
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR" className={`${display.variable} ${inter.variable}`} suppressHydrationWarning>
      <body>
        <a
          href="#conteudo"
          className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-[100] focus:rounded-full focus:bg-ink focus:px-5 focus:py-3 focus:text-sm focus:text-surface"
        >
          Pular para o conteúdo
        </a>
        <MotionProvider>{children}</MotionProvider>
        <Toaster
          position="top-center"
          toastOptions={{
            classNames: {
              toast: 'rounded-2xl border border-border bg-card text-ink shadow-lifted font-sans',
              description: 'text-muted-foreground',
            },
          }}
        />
      </body>
    </html>
  )
}
