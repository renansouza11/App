import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'
import { Logo } from '@/components/brand/logo'
import { AdminNav } from '@/components/app/admin-nav'
import { requireAdmin } from '@/lib/auth'

export const metadata = { title: 'Administração' }

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  await requireAdmin()

  return (
    <div className="min-h-dvh bg-cream">
      <header className="border-b border-border/70 bg-paper">
        <div className="mx-auto flex w-full max-w-[1320px] items-center justify-between gap-4 px-5 py-4 lg:px-10">
          <div className="flex items-center gap-4">
            <Logo />
            <span className="hidden rounded-full bg-forest/[0.07] px-3 py-1 text-[11px] uppercase tracking-[0.14em] text-forest sm:inline">
              Administração
            </span>
          </div>
          <Link
            href="/app"
            className="inline-flex items-center gap-2 text-sm text-muted-foreground transition-colors hover:text-forest"
          >
            <ArrowLeft className="h-4 w-4" /> Voltar ao app
          </Link>
        </div>
        <div className="mx-auto w-full max-w-[1320px] px-5 lg:px-10">
          <AdminNav />
        </div>
      </header>

      <main className="mx-auto w-full max-w-[1320px] px-5 py-8 lg:px-10">{children}</main>
    </div>
  )
}
