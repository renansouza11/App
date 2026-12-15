import Link from 'next/link'
import { Logo } from '@/components/brand/logo'
import { Button } from '@/components/ui/button'

export const metadata = { title: 'Configuração necessária' }

export default function ConfiguracaoNecessariaPage() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center px-5 text-center">
      <Logo />
      <h1 className="mt-10 text-display-sm">Backend ainda não configurado</h1>
      <p className="mt-4 max-w-md text-[15px] leading-relaxed text-muted-foreground">
        A área de assinantes precisa das credenciais do Supabase. Copie{' '}
        <code className="rounded bg-muted px-1.5 py-0.5 text-xs">.env.example</code> para{' '}
        <code className="rounded bg-muted px-1.5 py-0.5 text-xs">.env.local</code>, preencha as variáveis e reinicie o
        servidor.
      </p>
      <Button asChild variant="outline" className="mt-8">
        <Link href="/">Voltar para o início</Link>
      </Button>
    </main>
  )
}
