import { SectionHeading } from '@/components/ui/section-heading'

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
    <section className="py-24 md:py-32">
      <div className="selah-container">
        <SectionHeading
          eyebrow="O desafio"
          title="Manter uma rotina espiritual em família é mais difícil do que parece."
          description="Não por falta de fé. Por falta de estrutura."
        />

        <div className="mt-14 grid gap-px overflow-hidden rounded-2xl border border-border/70 bg-border/70 sm:grid-cols-2">
          {FRICTIONS.map((item, i) => (
            <div key={item.title} className="bg-surface p-8 md:p-10">
              <span className="font-display text-sm text-sun-600" aria-hidden>
                {String(i + 1).padStart(2, '0')}
              </span>
              <h3 className="mt-4 font-display text-xl leading-snug text-ink">{item.title}</h3>
              <p className="mt-3 text-[15px] leading-relaxed text-muted-foreground">{item.body}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
