import { SubscriptionPanel } from '@/components/app/subscription-panel'
import { Reveal } from '@/components/motion'
import { requireOnboarded } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'
import { isCaktoConfigured } from '@/lib/payments/cakto'
import type { Plan, PlanTier } from '@/types/database'

export const metadata = { title: 'Assinatura' }
export const dynamic = 'force-dynamic'

export default async function AssinaturaPage() {
  const ctx = await requireOnboarded()
  const supabase = await createClient()

  const { data: plans } = await supabase
    .from('plans')
    .select('*')
    .eq('is_active', true)
    .order('sort_order', { ascending: true })

  const tier = (ctx.subscription?.plan?.tier ?? 'free') as PlanTier

  return (
    <div>
      <Reveal>
        <header className="mb-8">
          <h1 className="text-display-sm">Assinatura</h1>
          <p className="mt-2.5 text-[15px] text-muted-foreground">
            Mude ou cancele quando quiser, sem ligação e sem retenção.
          </p>
        </header>
      </Reveal>

      <SubscriptionPanel
        plans={(plans ?? []) as Plan[]}
        subscription={ctx.subscription}
        currentTier={tier}
        /*
         * Checkout hospedado: basta a credencial do servidor, que é quem monta
         * o link da Cakto. Nada de chave pública no navegador, porque o
         * navegador não fala com a processadora.
         */
        paymentsConfigured={isCaktoConfigured()}
      />
    </div>
  )
}
