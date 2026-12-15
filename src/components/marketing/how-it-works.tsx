import { SectionHeading } from '@/components/ui/section-heading'
import { Reveal, RevealGroup, RevealItem } from '@/components/motion'

const STEPS = [
  {
    step: 'Primeiro',
    title: 'Conte sobre a sua família',
    body: 'Seis perguntas rápidas: quem mora com você, as faixas etárias, o objetivo espiritual e quanto tempo cabe no seu dia. Nada além disso.',
  },
  {
    step: 'Depois',
    title: 'Receba um caminho sob medida',
    body: 'O SELAH monta a sua rotina: o devocional de hoje, a jornada que combina com o seu momento e as experiências para fazer junto.',
  },
  {
    step: 'Todo dia',
    title: 'Dez minutos que ficam',
    body: 'Leitura breve, uma pergunta honesta e uma oração. O progresso fica registrado — e a retrospectiva mostra o caminho percorrido.',
  },
]

export function HowItWorks() {
  return (
    <section id="como-funciona" className="scroll-mt-20 bg-surface py-24 md:py-32">
      <div className="selah-container">
        <Reveal whenVisible>
          <SectionHeading
            eyebrow="Como funciona"
            title="Três passos. E então, constância."
            align="center"
          />
        </Reveal>

        <RevealGroup whenVisible className="relative mt-16 grid gap-10 md:grid-cols-3 md:gap-8">
          {/* Linha conectora no desktop */}
          <div
            className="absolute left-0 right-0 top-[22px] hidden h-px bg-gradient-to-r from-transparent via-sun to-transparent md:block"
            aria-hidden
          />

          {STEPS.map((s) => (
            <RevealItem key={s.step} className="relative text-center md:text-left">
              <div className="mx-auto mb-7 inline-flex h-11 w-fit items-center rounded-full bg-sun px-5 shadow-sun md:mx-0">
                <span className="whitespace-nowrap font-display text-[11px] font-bold uppercase tracking-[0.12em] text-ink">
                  {s.step}
                </span>
              </div>
              <h3 className="font-display text-xl font-semibold text-ink">{s.title}</h3>
              <p className="mt-3 text-[15px] leading-relaxed text-muted-foreground">{s.body}</p>
            </RevealItem>
          ))}
        </RevealGroup>
      </div>
    </section>
  )
}
