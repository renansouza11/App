import Link from 'next/link'
import { ArrowRight } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { SelahMark } from '@/components/brand/logo'
import { Reveal } from '@/components/motion'

export function FinalCta() {
  return (
    <section className="bg-background pb-24 pt-4 md:pb-32">
      <div className="selah-container">
        <Reveal whenVisible className="rounded-[2.5rem] bg-sun px-6 py-20 text-center shadow-sun md:px-16 md:py-24">
          <SelahMark className="mx-auto h-9 w-9 text-ink" />
          <h2 className="mx-auto mt-8 max-w-3xl text-display-lg text-balance font-bold text-ink">
            Comece hoje. Daqui a um ano, a sua família vai lembrar deste dia.
          </h2>
          <p className="mx-auto mt-6 max-w-xl text-base leading-relaxed text-ink/70">
            Leva menos de dois minutos para criar a sua conta e receber o primeiro devocional.
          </p>
          <div className="mt-10 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Button asChild variant="dark" size="lg">
              <Link href="/cadastro">
                Começar gratuitamente <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
            <Button asChild variant="ghost" size="lg" className="hover:bg-ink/10">
              <Link href="/entrar">Já tenho conta</Link>
            </Button>
          </div>
        </Reveal>
      </div>
    </section>
  )
}
