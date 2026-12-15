import { SectionHeading } from '@/components/ui/section-heading'
import { Reveal, RevealGroup, RevealItem } from '@/components/motion'

const FRICTIONS = [
  {
    title: 'A intenção existe. O horário, não.',
    body: 'A maioria das famílias quer orar junta. O que falta raramente é vontade — é um momento definido que sobreviva à correria da semana.',
  },
  {
    title: 'Ninguém sabe por onde começar.',
    body: 'Abrir a Bíblia sem direção costuma terminar em culpa. Um roteiro curto resolve mais do que um plano ambicioso que nunca começa.',
  },
  {
    title: 'O conteúdo não fala com todas as idades.',
    body: 'O que funciona para um casal não funciona para uma criança de sete anos. Sem adaptação, alguém sempre fica de fora da conversa.',
  },
  {
    title: 'A constância se perde no terceiro dia.',
    body: 'Sem registro do que já foi feito, cada semana recomeça do zero. O progresso visível é o que sustenta o hábito.',
  },
]

export function ChallengeSection() {
  return (
    <section className="bg-background py-24 md:py-32">
      <div className="selah-container">
        <Reveal whenVisible>
          <SectionHeading
            eyebrow="O desafio"
            title="Manter uma rotina espiritual em família é mais difícil do que parece."
            description="Não por falta de fé. Por falta de estrutura."
          />
        </Reveal>

        <RevealGroup whenVisible className="mt-14 grid gap-4 sm:grid-cols-2">
          {FRICTIONS.map((item, i) => (
            <RevealItem key={item.title} className="rounded-3xl bg-surface p-8 shadow-subtle md:p-10">
              <span
                className="flex h-9 w-9 items-center justify-center rounded-full bg-sun-100 font-display text-sm font-bold text-sun-600"
                aria-hidden
              >
                {String(i + 1).padStart(2, '0')}
              </span>
              <h3 className="mt-5 font-display text-xl font-semibold leading-snug text-ink">{item.title}</h3>
              <p className="mt-3 text-[15px] leading-relaxed text-muted-foreground">{item.body}</p>
            </RevealItem>
          ))}
        </RevealGroup>
      </div>
    </section>
  )
}
