import Link from 'next/link'
import { ArrowRight } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { SelahMark } from '@/components/brand/logo'

export function FinalCta() {
  return (
    <section className="forest-surface py-24 md:py-32">
      <div className="selah-container text-center">
        <SelahMark className="mx-auto h-9 w-9 text-sun-600" />
        <h2 className="mx-auto mt-8 max-w-3xl text-display-lg text-balance text-surface">
          Comece hoje. Daqui a um ano, a sua família vai lembrar deste dia.
        </h2>
        <p className="mx-auto mt-6 max-w-xl text-base leading-relaxed text-surface/65">
          Leva menos de dois minutos para criar a sua conta e receber o primeiro devocional.
        </p>
        <div className="mt-10 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <Button asChild variant="gold" size="lg">
            <Link href="/cadastro">
              Começar gratuitamente <ArrowRight className="h-4 w-4" />
            </Link>
          </Button>
          <Button asChild variant="ghost" size="lg" className="text-surface hover:bg-surface/10">
            <Link href="/entrar">Já tenho conta</Link>
          </Button>
        </div>
      </div>
    </section>
  )
}
