import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Logo } from '@/components/brand/logo'

export const metadata = { title: 'Página não encontrada' }

export default function NotFound() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-surface px-6 text-center">
      <Logo />
      <p className="mt-12 text-[11px] uppercase tracking-[0.18em] text-muted-foreground">Erro 404</p>
      <h1 className="mt-4 font-display text-display-sm text-ink">Esta página não existe</h1>
      <p className="mt-4 max-w-md text-[15px] leading-relaxed text-muted-foreground">
        O endereço pode ter mudado, ou o conteúdo pode ter sido arquivado. Nada se perdeu do seu lado.
      </p>
      <div className="mt-9 flex flex-wrap items-center justify-center gap-3">
        <Button asChild>
          <Link href="/app">Ir para o aplicativo</Link>
        </Button>
        <Button asChild variant="outline">
          <Link href="/">Página inicial</Link>
        </Button>
      </div>
    </main>
  )
}
