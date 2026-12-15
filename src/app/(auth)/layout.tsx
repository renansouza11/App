import Link from 'next/link'
import { Logo } from '@/components/brand/logo'

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid min-h-dvh lg:grid-cols-[1fr_1.05fr]">
      {/* Coluna do formulário */}
      <div className="flex flex-col px-5 py-8 sm:px-10 lg:px-16">
        <Link href="/" className="inline-flex w-fit rounded-lg">
          <Logo />
        </Link>
        <div className="flex flex-1 items-center justify-center py-12">
          <div className="w-full max-w-[400px] animate-fade-up">{children}</div>
        </div>
        <p className="text-center text-xs text-muted-foreground lg:text-left">
          Ao continuar você concorda com os{' '}
          <Link href="/termos" className="underline underline-offset-2 hover:text-ink">termos de uso</Link> e a{' '}
          <Link href="/privacidade" className="underline underline-offset-2 hover:text-ink">política de privacidade</Link>.
        </p>
      </div>

      {/* Coluna editorial */}
      <div className="relative hidden flex-col justify-end bg-sun-100 p-16 lg:flex">
        <div className="relative max-w-md">
          <span className="mb-7 block h-[3px] w-12 rounded-full bg-sun" aria-hidden />
          <p className="font-display text-[1.75rem] font-semibold leading-snug text-ink">
            “Aquietai-vos, e sabei que eu sou Deus.”
          </p>
          <p className="mt-5 text-sm text-ink/55">Salmos 46:10</p>
          <p className="mt-12 text-[15px] leading-relaxed text-ink/70">
            <em className="not-italic font-semibold text-ink">Selah</em> aparece setenta e uma vezes nos Salmos.
            Acredita-se que indicava uma pausa — um instante para parar e contemplar o que acabou de ser dito.
          </p>
        </div>
      </div>
    </div>
  )
}
