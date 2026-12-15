import { SectionHeading } from '@/components/ui/section-heading'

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
        <SectionHeading
          eyebrow="Como funciona"
          title="Três passos. E então, constância."
          align="center"
        />

        <div className="relative mt-16 grid gap-10 md:grid-cols-3 md:gap-8">
          {/* Linha conectora no desktop */}
          <div
            className="absolute left-0 right-0 top-[34px] hidden h-px bg-gradient-to-r from-transparent via-gold/35 to-transparent md:block"
            aria-hidden
          />

          {STEPS.map((s) => (
            <div key={s.step} className="relative text-center md:text-left">
              <div className="mx-auto mb-7 flex h-[68px] w-[68px] items-center justify-center rounded-full border border-sun/30 bg-surface md:mx-0">
                <span className="font-display text-xs uppercase tracking-[0.1em] text-sun-600">{s.step}</span>
              </div>
              <h3 className="font-display text-xl text-ink">{s.title}</h3>
              <p className="mt-3 text-[15px] leading-relaxed text-muted-foreground">{s.body}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
