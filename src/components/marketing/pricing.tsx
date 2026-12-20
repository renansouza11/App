import Link from 'next/link'
import { Check } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { SectionHeading } from '@/components/ui/section-heading'
import { Reveal, RevealGroup, RevealItem } from '@/components/motion'
import { createClient } from '@/lib/supabase/server'
import { cn, formatCurrency } from '@/lib/utils'
import type { Plan, PlanTier } from '@/types/database'

/**
 * Apresentação, não preço.
 *
 * Nome, descrição, valor e lista de recursos vêm do banco (tabela `plans`), que
 * é a mesma fonte usada pelo painel de assinatura e pela rota de checkout. Só o
 * que é puramente visual mora aqui: o texto do botão e qual cartão recebe
 * destaque. Assim um preço alterado no Supabase aparece na landing sem deploy,
 * e nunca há dois números divergentes para o mesmo plano.
 */
const APRESENTACAO: Record<PlanTier, { cta: string; highlighted?: boolean }> = {
  free: { cta: 'Começar gratuitamente' },
  individual: { cta: 'Assinar Individual' },
  family: { cta: 'Assinar Família', highlighted: true },
  premium: { cta: 'Assinar Premium' },
}

/**
 * Reserva usada apenas se o banco estiver fora do ar no momento da renderização.
 * Existe para a landing pública não ficar sem a seção de planos — e por isso traz
 * um aviso visível de que os valores podem estar desatualizados, em vez de
 * apresentar números antigos como se fossem os atuais.
 */
const RESERVA: Array<Pick<Plan, 'tier' | 'name' | 'description' | 'price_cents' | 'features'>> = [
  {
    tier: 'free',
    name: 'Gratuito',
    description: 'Experimente a rotina SELAH sem compromisso.',
    price_cents: 0,
    features: ['3 devocionais por semana', '1 jornada demonstrativa', 'Diário de oração com até 10 registros', 'Progresso semanal'],
  },
  {
    tier: 'individual',
    name: 'SELAH Individual',
    description: 'Para quem quer construir uma rotina espiritual consistente.',
    price_cents: 1490,
    features: ['Devocionais diários ilimitados', 'Planos de leitura bíblica', 'Diário de oração completo', 'Todas as jornadas espirituais', 'Histórico e retrospectivas'],
  },
  {
    tier: 'family',
    name: 'SELAH Família',
    description: 'A experiência completa para o núcleo familiar.',
    price_cents: 2490,
    features: ['Tudo do plano Individual', 'Experiências em família', 'Devocionais para casais', 'SELAH Kids', 'Atividades e desafios familiares', 'Calendário familiar'],
  },
  {
    tier: 'premium',
    name: 'SELAH Premium',
    description: 'Personalização profunda com inteligência artificial.',
    price_cents: 3490,
    features: ['Tudo do plano Família', 'Devocionais gerados sob medida', 'Jornadas personalizadas com IA', 'Planos de leitura personalizados', 'Retrospectivas espirituais mensais'],
  },
]

export async function Pricing() {
  const supabase = await createClient()

  const { data } = await supabase
    .from('plans')
    .select('tier, name, description, price_cents, features')
    .eq('is_active', true)
    .order('sort_order', { ascending: true })

  const doBanco = Array.isArray(data) && data.length > 0
  const planos = doBanco ? (data as typeof RESERVA) : RESERVA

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
          {planos.map((plan) => {
            const visual = APRESENTACAO[plan.tier] ?? { cta: `Assinar ${plan.name}` }
            const gratuito = plan.price_cents === 0

            return (
              <RevealItem
                key={plan.tier}
                className={cn(
                  'relative flex flex-col rounded-3xl p-7 transition-shadow duration-500 ease-selah',
                  visual.highlighted
                    ? 'bg-sun text-ink shadow-sun lg:-my-4 lg:py-11'
                    : 'bg-surface shadow-subtle hover:shadow-soft',
                )}
              >
                {visual.highlighted && (
                  <span className="absolute -top-3 left-7 rounded-full bg-ink px-3.5 py-1 text-[11px] font-medium uppercase tracking-[0.1em] text-surface">
                    Mais escolhido
                  </span>
                )}

                <h3 className="font-display text-lg font-semibold text-ink">{plan.name}</h3>
                <p className={cn('mt-1.5 text-[13px] leading-relaxed', visual.highlighted ? 'text-ink/65' : 'text-muted-foreground')}>
                  {plan.description}
                </p>

                <div className="mt-6 flex items-baseline gap-1.5">
                  <span className="font-display text-[2.1rem] font-bold leading-none text-ink">
                    {gratuito ? 'R$ 0' : formatCurrency(plan.price_cents / 100)}
                  </span>
                  <span className={cn('text-sm', visual.highlighted ? 'text-ink/55' : 'text-muted-foreground')}>/mês</span>
                </div>

                <ul className="mt-7 flex-1 space-y-3">
                  {plan.features.map((f) => (
                    <li key={f} className="flex items-start gap-2.5">
                      <Check className={cn('mt-0.5 h-4 w-4 shrink-0', visual.highlighted ? 'text-ink' : 'text-sun-600')} aria-hidden />
                      <span className={cn('text-[13px] leading-relaxed', visual.highlighted ? 'text-ink/80' : 'text-ink/75')}>{f}</span>
                    </li>
                  ))}
                </ul>

                <Button
                  asChild
                  variant={visual.highlighted ? 'dark' : gratuito ? 'outline' : 'subtle'}
                  className="mt-8 w-full"
                >
                  <Link href={gratuito ? '/cadastro' : `/cadastro?plano=${plan.tier}`}>{visual.cta}</Link>
                </Button>
              </RevealItem>
            )
          })}
        </RevealGroup>

        <p className="mt-10 text-center text-sm text-muted-foreground">
          Pagamento via PIX ou cartão de crédito. Renovação mensal automática, cancelável a qualquer momento.
          {!doBanco && ' Valores sujeitos a confirmação no momento da contratação.'}
        </p>
      </div>
    </section>
  )
}
