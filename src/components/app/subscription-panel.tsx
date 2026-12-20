'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Check, ExternalLink, Loader2, ShieldCheck } from 'lucide-react'
import { toast } from 'sonner'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { cn, formatCurrency } from '@/lib/utils'
import type { Plan, PlanTier, Subscription } from '@/types/database'

interface Props {
  plans: Plan[]
  subscription: (Subscription & { plan: Plan | null }) | null
  currentTier: PlanTier
  paymentsConfigured: boolean
}

const TIER_RANK: Record<PlanTier, number> = { free: 0, individual: 1, family: 2, premium: 3 }

/**
 * Painel de assinatura — checkout hospedado pela Cakto.
 *
 * O SELAH NÃO coleta cartão, CPF nem telefone. Este painel só pede a confirmação
 * do plano e redireciona para a página de pagamento da Cakto, que cuida dos
 * dados sensíveis e da cobrança recorrente. Duas consequências diretas:
 *
 *   - nenhum dado de cartão trafega ou é processado por nós, o que mantém o
 *     SELAH fora do escopo de PCI-DSS;
 *   - não pedimos nenhum documento que não seja necessário para o serviço.
 *
 * O acesso pago só é liberado pelo webhook, depois da confirmação da Cakto.
 * Nada aqui no navegador muda o plano de ninguém.
 */
export function SubscriptionPanel({ plans, subscription, currentTier, paymentsConfigured }: Props) {
  const router = useRouter()
  const [selected, setSelected] = useState<Plan | null>(null)
  const [loading, setLoading] = useState(false)
  const [canceling, setCanceling] = useState(false)

  async function goToCheckout() {
    if (!selected) return
    setLoading(true)
    try {
      const response = await fetch('/api/pagamentos/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ planId: selected.id }),
      })
      const result = await response.json()

      if (!response.ok || !result.checkoutUrl) {
        toast.error(result.error ?? 'Não foi possível iniciar o pagamento.')
        setLoading(false)
        return
      }

      // Navegação de verdade: a pessoa sai daqui e vai pagar na Cakto.
      // `loading` continua ligado de propósito — a página está indo embora.
      window.location.href = result.checkoutUrl as string
    } catch {
      toast.error('Falha de conexão. Nada foi cobrado. Tente novamente.')
      setLoading(false)
    }
  }

  async function cancel() {
    setCanceling(true)
    try {
      const response = await fetch('/api/pagamentos/cancelar', { method: 'POST' })
      const data = await response.json()
      if (!response.ok) {
        toast.error(data.error ?? 'Não foi possível cancelar.')
        return
      }
      toast.success(data.message)
      router.refresh()
    } catch {
      toast.error('Falha de conexão.')
    } finally {
      setCanceling(false)
    }
  }

  const isPaid = currentTier !== 'free'
  const statusLabel: Record<string, string> = {
    active: 'Ativa',
    trialing: 'Em teste',
    pending: 'Aguardando confirmação',
    past_due: 'Pagamento em atraso',
    canceled: 'Cancelada',
    expired: 'Expirada',
  }

  const periodoFuturo =
    subscription?.current_period_end &&
    new Date(subscription.current_period_end).getTime() > Date.now()

  return (
    <div className="space-y-7">
      {/* Situação atual */}
      <section className="rounded-3xl bg-card shadow-subtle p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-[11px] uppercase tracking-[0.16em] text-muted-foreground">Seu plano</p>
            <p className="mt-2 font-display text-2xl text-ink">{subscription?.plan?.name ?? 'Gratuito'}</p>
            {subscription && (
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <Badge variant={subscription.status === 'active' ? 'success' : 'muted'}>
                  {statusLabel[subscription.status] ?? subscription.status}
                </Badge>
                {subscription.current_period_end && (
                  <span className="text-[13px] text-muted-foreground">
                    {subscription.status === 'canceled'
                      ? `Acesso até ${new Date(subscription.current_period_end).toLocaleDateString('pt-BR')}`
                      : `Renova em ${new Date(subscription.current_period_end).toLocaleDateString('pt-BR')}`}
                  </span>
                )}
              </div>
            )}
          </div>

          {isPaid && subscription?.status !== 'canceled' && (
            <Button variant="ghost" size="sm" onClick={cancel} disabled={canceling}>
              {canceling && <Loader2 className="h-4 w-4 animate-spin" />}
              Cancelar assinatura
            </Button>
          )}
        </div>

        {subscription?.status === 'canceled' && periodoFuturo && (
          <div className="mt-5 rounded-xl border border-border bg-muted/40 p-4">
            <p className="text-sm text-ink">
              Assinatura cancelada. Você continua com acesso completo até{' '}
              {new Date(subscription.current_period_end!).toLocaleDateString('pt-BR')}, porque este período já
              está pago. Depois disso, sua conta volta ao plano gratuito e nada mais é cobrado.
            </p>
          </div>
        )}

        {subscription?.pending_plan_id && (
          <div className="mt-5 rounded-xl border border-lilac-300/50 bg-lilac-100 p-4">
            <p className="text-sm text-ink">
              Troca para o plano{' '}
              <strong className="font-medium">
                {plans.find((p) => p.id === subscription.pending_plan_id)?.name ??
                  subscription.pending_plan_id}
              </strong>{' '}
              em análise. Seu acesso atual continua valendo até a cobrança ser confirmada; se ela for recusada, o plano
              de hoje permanece.
            </p>
          </div>
        )}

        {subscription?.status === 'pending' && (
          <div className="mt-5 rounded-xl border border-sun/30 bg-sun/[0.07] p-4">
            <p className="text-sm text-ink">
              Sua cobrança ainda não foi confirmada. Se você escolheu Pix ou boleto, o acesso é liberado
              automaticamente assim que o pagamento cair.
            </p>
            {subscription.checkout_url && (
              <a
                href={subscription.checkout_url}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-3 inline-flex items-center gap-1.5 text-sm font-medium text-ink underline underline-offset-4"
              >
                Retomar o pagamento <ExternalLink className="h-3.5 w-3.5" />
              </a>
            )}
          </div>
        )}

        {subscription?.status === 'past_due' && (
          <div className="mt-5 rounded-xl border border-destructive/25 bg-destructive/[0.05] p-4">
            <p className="text-sm text-destructive">
              Não identificamos o pagamento desta renovação. Regularize para manter o acesso completo.
            </p>
          </div>
        )}
      </section>

      {!paymentsConfigured && (
        <div className="rounded-xl border border-border bg-muted/50 p-4 text-sm text-muted-foreground">
          O provedor de pagamentos ainda não está configurado nesta instalação. O checkout fica indisponível até que as
          credenciais da Cakto sejam preenchidas.
        </div>
      )}

      {/* Planos */}
      <section>
        <h2 className="mb-5 font-display text-base text-ink">Planos disponíveis</h2>
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          {plans.map((plan) => {
            const isCurrent = plan.tier === currentTier
            const isUpgrade = TIER_RANK[plan.tier] > TIER_RANK[currentTier]

            return (
              <div
                key={plan.id}
                className={cn(
                  'flex flex-col rounded-2xl border p-6 transition-all duration-300 ease-selah',
                  isCurrent ? 'border-ink bg-ink/[0.04]' : 'border-border/70 bg-card hover:border-ink/25',
                )}
              >
                <div className="mb-3 flex items-center justify-between gap-2">
                  <h3 className="font-display text-[17px] text-ink">{plan.name}</h3>
                  {isCurrent && <Badge variant="success">Atual</Badge>}
                </div>

                <div className="flex items-baseline gap-1.5">
                  <span className="font-display text-[1.75rem] leading-none text-ink">
                    {plan.price_cents === 0 ? 'R$ 0' : formatCurrency(plan.price_cents / 100)}
                  </span>
                  <span className="text-[13px] text-muted-foreground">/mês</span>
                </div>

                <ul className="mt-5 flex-1 space-y-2.5">
                  {plan.features.map((f) => (
                    <li key={f} className="flex items-start gap-2">
                      <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-sun-600" aria-hidden />
                      <span className="text-[13px] leading-relaxed text-ink/75">{f}</span>
                    </li>
                  ))}
                </ul>

                {plan.id !== 'free' && !isCurrent && (
                  <Button
                    className="mt-6 w-full"
                    variant={isUpgrade ? 'default' : 'subtle'}
                    size="sm"
                    disabled={!paymentsConfigured}
                    onClick={() => setSelected(plan)}
                  >
                    {isUpgrade ? 'Assinar' : 'Mudar para este plano'}
                  </Button>
                )}
              </div>
            )
          })}
        </div>
      </section>

      {/* Confirmação antes de sair para o checkout */}
      <Dialog open={Boolean(selected)} onOpenChange={(open) => !open && !loading && setSelected(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Assinar {selected?.name}</DialogTitle>
            <DialogDescription>
              {selected && formatCurrency(selected.price_cents / 100)} por mês. Cancele quando quiser, em um
              clique, sem ligação e sem retenção.
            </DialogDescription>
          </DialogHeader>

          <p className="flex items-start gap-2 rounded-2xl bg-sun-100 p-4 text-[13px] leading-relaxed text-ink/80">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-sun-600" aria-hidden />
            <span>
              O pagamento acontece na página da Cakto, nossa processadora. Os dados do cartão são informados lá e
              nunca passam pelo SELAH. Ao terminar, você volta para cá.
            </span>
          </p>

          <Button onClick={goToCheckout} loading={loading} className="w-full" size="lg">
            Ir para o pagamento
          </Button>

          <p className="text-center text-xs leading-relaxed text-muted-foreground">
            O acesso completo é liberado automaticamente assim que a cobrança for confirmada.
          </p>
        </DialogContent>
      </Dialog>
    </div>
  )
}
