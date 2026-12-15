import Link from 'next/link'
import { Check } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { SectionHeading } from '@/components/ui/section-heading'
import { Reveal, RevealGroup, RevealItem } from '@/components/motion'
import { cn } from '@/lib/utils'
import { formatCurrency } from '@/lib/utils'

interface PricingPlan {
  id: string
  name: string
  price: number
  tagline: string
  features: string[]
  highlighted?: boolean
  cta: string
}

export const PRICING_PLANS: PricingPlan[] = [
  {
    id: 'free',
    name: 'Gratuito',
    price: 0,
    tagline: 'Para experimentar a rotina sem compromisso.',
    features: ['3 devocionais por semana', '1 jornada demonstrativa', 'Diário de oração com até 10 registros', 'Progresso semanal'],
    cta: 'Começar gratuitamente',
  },
  {
    id: 'individual',
    name: 'SELAH Individual',
    price: 14.9,
    tagline: 'Para quem quer construir constância.',
    features: ['Devocionais diários ilimitados', 'Planos de leitura bíblica', 'Diário de oração completo', 'Todas as jornadas espirituais', 'Histórico e retrospectivas'],
    cta: 'Assinar Individual',
  },
  {
    id: 'family',
    name: 'SELAH Família',
    price: 24.9,
    tagline: 'A experiência completa para a casa.',
    features: ['Tudo do Individual', 'Experiências em família', 'Devocionais para casais', 'SELAH Kids', 'Atividades e desafios familiares', 'Calendário e histórico familiar'],
    highlighted: true,
    cta: 'Assinar Família',
  },
  {
    id: 'premium',
    name: 'SELAH Premium',
    price: 34.9,
    tagline: 'Personalização profunda, mês a mês.',
    features: ['Tudo do Família', 'Devocionais gerados sob medida', 'Jornadas personalizadas', 'Planos de leitura personalizados', 'Retrospectivas espirituais mensais'],
    cta: 'Assinar Premium',
  },
]

export function Pricing() {
  return (
    <section id="planos" className="scroll-mt-20 bg-background py-24 md:py-32">
      <div className="selah-container">
        <Reveal whenVisible>
          <SectionHeading
            eyebrow="Planos"
            title="Escolha o tamanho da sua experiência."
            description="Comece de graça. Mude ou cancele quando quiser, sem ligação e sem retenção."
            align="center"
          />
        </Reveal>

        <RevealGroup whenVisible className="mt-16 grid gap-5 lg:grid-cols-4">
          {PRICING_PLANS.map((plan) => (
            <RevealItem
              key={plan.id}
              className={cn(
                'relative flex flex-col rounded-3xl p-7 transition-shadow duration-500 ease-selah',
                plan.highlighted
                  ? 'bg-sun text-ink shadow-sun lg:-my-4 lg:py-11'
                  : 'bg-surface shadow-subtle hover:shadow-soft',
              )}
            >
              {plan.highlighted && (
                <span className="absolute -top-3 left-7 rounded-full bg-ink px-3.5 py-1 text-[11px] font-medium uppercase tracking-[0.1em] text-surface">
                  Mais escolhido
                </span>
              )}

              <h3 className="font-display text-lg font-semibold text-ink">{plan.name}</h3>
              <p className={cn('mt-1.5 text-[13px] leading-relaxed', plan.highlighted ? 'text-ink/65' : 'text-muted-foreground')}>
                {plan.tagline}
              </p>

              <div className="mt-6 flex items-baseline gap-1.5">
                <span className="font-display text-[2.1rem] font-bold leading-none text-ink">
                  {plan.price === 0 ? 'R$ 0' : formatCurrency(plan.price)}
                </span>
                <span className={cn('text-sm', plan.highlighted ? 'text-ink/55' : 'text-muted-foreground')}>/mês</span>
              </div>

              <ul className="mt-7 flex-1 space-y-3">
                {plan.features.map((f) => (
                  <li key={f} className="flex items-start gap-2.5">
                    <Check className={cn('mt-0.5 h-4 w-4 shrink-0', plan.highlighted ? 'text-ink' : 'text-sun-600')} aria-hidden />
                    <span className={cn('text-[13px] leading-relaxed', plan.highlighted ? 'text-ink/80' : 'text-ink/75')}>{f}</span>
                  </li>
                ))}
              </ul>

              <Button
                asChild
                variant={plan.highlighted ? 'dark' : plan.id === 'free' ? 'outline' : 'subtle'}
                className="mt-8 w-full"
              >
                <Link href={plan.id === 'free' ? '/cadastro' : `/cadastro?plano=${plan.id}`}>{plan.cta}</Link>
              </Button>
            </RevealItem>
          ))}
        </RevealGroup>

        <p className="mt-10 text-center text-sm text-muted-foreground">
          Pagamento via PIX ou cartão de crédito. Renovação mensal automática, cancelável a qualquer momento.
        </p>
      </div>
    </section>
  )
}
