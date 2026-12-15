import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'
import { Logo } from '@/components/brand/logo'
import { SiteFooter } from '@/components/marketing/site-footer'

export default function LegalLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col bg-paper">
      <header className="border-b border-border/70">
        <div className="selah-container flex h-20 items-center justify-between">
          <Link href="/" aria-label="SELAH — página inicial">
            <Logo />
          </Link>
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-sm text-forest/70 transition-colors hover:text-forest"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden />
            Voltar
          </Link>
        </div>
      </header>

      <main className="flex-1 py-16 sm:py-24">
        <div className="selah-container">
          <article className="legal-prose mx-auto max-w-[68ch]">{children}</article>
        </div>
      </main>

      <SiteFooter />
    </div>
  )
}
