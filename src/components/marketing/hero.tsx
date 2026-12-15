import Image from 'next/image'
import Link from 'next/link'
import { ArrowRight } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Reveal } from '@/components/motion'
import { EDITORIAL_IMAGES } from '@/lib/media'

export function Hero() {
  return (
    <section className="relative overflow-hidden bg-background pb-24 pt-[128px] md:pb-32 md:pt-[168px]">
      {/* Luz quente no alto, como o amanhecer do cartão principal do app. */}
      <div
        className="pointer-events-none absolute inset-x-0 top-0 h-[460px]"
        style={{
          background:
            'radial-gradient(ellipse 70% 100% at 50% 0%, rgba(255, 196, 67, 0.28), rgba(255, 196, 67, 0) 70%)',
        }}
        aria-hidden
      />

      <div className="selah-container relative">
        <div className="grid items-center gap-14 lg:grid-cols-[1.05fr_0.95fr] lg:gap-16">
          <div>
            <Reveal>
              <div className="mb-7 inline-flex items-center gap-2.5 rounded-full bg-surface px-4 py-1.5 shadow-subtle">
                <span className="h-1.5 w-1.5 rounded-full bg-sun" aria-hidden />
                <span className="text-xs tracking-[0.14em] text-ink/60">PLATAFORMA DE ESPIRITUALIDADE FAMILIAR</span>
              </div>
            </Reveal>

            <Reveal delay={0.07}>
              <h1 className="text-display-xl text-balance font-bold text-ink">
                A fé que você cultiva hoje transforma o{' '}
                <em className="relative not-italic">
                  <span
                    className="absolute inset-x-[-0.1em] bottom-0 h-[0.22em] rounded-full bg-sun"
                    aria-hidden
                  />
                  <span className="relative">legado</span>
                </em>{' '}
                da sua família.
              </h1>
            </Reveal>

            <Reveal delay={0.14}>
              <p className="mt-7 max-w-xl text-lg leading-relaxed text-muted-foreground">
                Uma experiência diária de devocionais, oração e aprendizado bíblico para aproximar sua família de Deus.
              </p>
            </Reveal>

            <Reveal delay={0.21}>
              <div className="mt-10 flex flex-col gap-3 sm:flex-row sm:items-center">
                <Button asChild size="lg">
                  <Link href="/cadastro">
                    Começar gratuitamente
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </Button>
                <Button asChild variant="ghost" size="lg">
                  <a href="#como-funciona">Conhecer o SELAH</a>
                </Button>
              </div>

              <p className="mt-6 text-sm text-muted-foreground">
                Sem cartão de crédito para começar. Cancele quando quiser.
              </p>
            </Reveal>
          </div>

          {/* Fotografia editorial */}
          <Reveal delay={0.18} className="relative">
            <div className="relative aspect-[4/5] w-full overflow-hidden rounded-[2.5rem] bg-sand-300 shadow-lifted sm:aspect-[5/5] lg:aspect-[4/5]">
              <Image
                src={EDITORIAL_IMAGES.hero.src}
                alt={EDITORIAL_IMAGES.hero.alt}
                fill
                priority
                sizes="(max-width: 1024px) 100vw, 46vw"
                className="object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-ink/25 via-transparent to-transparent" aria-hidden />
            </div>

            {/* Cartão flutuante — versículo do dia */}
            <div className="absolute -bottom-6 -left-4 w-[17rem] rounded-3xl bg-surface p-5 shadow-lifted sm:-left-8">
              <div className="mb-2.5 flex items-center gap-2">
                <span className="rule-gold" aria-hidden />
                <span className="text-[11px] font-medium uppercase tracking-[0.16em] text-sun-600">Hoje</span>
              </div>
              <p className="font-display text-[15px] font-semibold leading-snug text-ink">
                “Refrigera a minha alma; guia-me pelas veredas da justiça.”
              </p>
              <p className="mt-2.5 text-xs text-muted-foreground">Salmos 23:3 · 5 min de leitura</p>
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  )
}
