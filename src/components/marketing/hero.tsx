import Image from 'next/image'
import Link from 'next/link'
import { ArrowRight } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { EDITORIAL_IMAGES } from '@/lib/media'

export function Hero() {
  return (
    <section className="forest-surface relative overflow-hidden pb-24 pt-[128px] md:pb-32 md:pt-[168px]">
      {/* Textura editorial sutil */}
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.035]"
        style={{
          backgroundImage:
            'repeating-linear-gradient(0deg, transparent, transparent 3px, rgba(247,243,233,1) 3px, rgba(247,243,233,1) 4px)',
        }}
        aria-hidden
      />

      <div className="selah-container relative">
        <div className="grid items-center gap-14 lg:grid-cols-[1.05fr_0.95fr] lg:gap-16">
          <div className="animate-fade-up">
            <div className="mb-7 inline-flex items-center gap-2.5 rounded-full border border-surface/15 bg-surface/[0.06] px-4 py-1.5">
              <span className="h-1.5 w-1.5 rounded-full bg-sun" aria-hidden />
              <span className="text-xs tracking-[0.14em] text-surface/75">PLATAFORMA DE ESPIRITUALIDADE FAMILIAR</span>
            </div>

            <h1 className="text-display-xl text-balance font-normal text-surface">
              A fé que você cultiva hoje transforma o{' '}
              <em className="not-italic text-sun-300">legado</em> da sua família.
            </h1>

            <p className="mt-7 max-w-xl text-lg leading-relaxed text-surface/70">
              Uma experiência diária de devocionais, oração e aprendizado bíblico para aproximar sua família de Deus.
            </p>

            <div className="mt-10 flex flex-col gap-3 sm:flex-row sm:items-center">
              <Button asChild variant="gold" size="lg">
                <Link href="/cadastro">
                  Começar gratuitamente
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
              <Button
                asChild
                variant="ghost"
                size="lg"
                className="text-surface hover:bg-surface/10"
              >
                <a href="#como-funciona">Conhecer o SELAH</a>
              </Button>
            </div>

            <p className="mt-6 text-sm text-surface/45">
              Sem cartão de crédito para começar. Cancele quando quiser.
            </p>
          </div>

          {/* Fotografia editorial */}
          <div className="relative animate-fade-up [animation-delay:150ms]">
            <div className="relative aspect-[4/5] w-full overflow-hidden rounded-[2rem] bg-ink-600 shadow-lifted sm:aspect-[5/5] lg:aspect-[4/5]">
              <Image
                src={EDITORIAL_IMAGES.hero.src}
                alt={EDITORIAL_IMAGES.hero.alt}
                fill
                priority
                sizes="(max-width: 1024px) 100vw, 46vw"
                className="object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-forest/70 via-forest/5 to-transparent" aria-hidden />
            </div>

            {/* Cartão flutuante — versículo do dia */}
            <div className="absolute -bottom-6 -left-4 w-[17rem] rounded-2xl border border-border/60 bg-surface p-5 shadow-lifted sm:-left-8">
              <div className="mb-2.5 flex items-center gap-2">
                <span className="rule-gold" aria-hidden />
                <span className="text-[11px] font-medium uppercase tracking-[0.16em] text-sun-600">Hoje</span>
              </div>
              <p className="font-display text-[15px] leading-snug text-ink">
                “Refrigera a minha alma; guia-me pelas veredas da justiça.”
              </p>
              <p className="mt-2.5 text-xs text-muted-foreground">Salmos 23:3 · 5 min de leitura</p>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
