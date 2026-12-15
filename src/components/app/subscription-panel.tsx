'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Check, ExternalLink, Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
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

export function SubscriptionPanel({ plans, subscription, currentTier, paymentsConfigured }: Props) {
  const router = useRouter()
  const [selected, setSelected] = useState<Plan | null>(null)
  const [billingType, setBillingType] = useState<'PIX' | 'CREDIT_CARD'>('PIX')
  const [cpfCnpj, setCpfCnpj] = useState('')
  const [loading, setLoading] = useState(false)
  const [canceling, setCanceling] = useState(false)

  async function startCheckout(e: React.FormEvent) {
    e.preventDefault()
    if (!selected) return
    setLoading(true)
    try {
      const response = await fetch('/api/pagamentos/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ planId: selected.id, billingType, cpfCnpj: cpfCnpj.replace(/\D/g, '') }),
      })
      const data = await response.json()

      if (!response.ok) {
        toast.error(data.error ?? 'Não foi possível iniciar o checkout.')
        return
      }

      if (data.checkoutUrl) {
        toast.success('Cobrança gerada.', { description: 'Abrimos a página de pagamento em uma nova aba.' })
        window.open(data.checkoutUrl, '_blank', 'noopener,noreferrer')
      } else {
        toast.success(data.message ?? 'Assinatura criada.')
      }
      setSelected(null)
      router.refresh()
    } catch {
      toast.error('Falha de conexão. Tente novamente.')
    } finally {
      setLoading(false)
    }
  }

  async function cancel() {
    setCanceling(true)
    try {
      const response = await fetch('/api/pagamentos/cancelar', { method: 'POST' })
      const data = await response.json()
      if (!response.ok) { toast.error(data.error ?? 'Não foi possível cancelar.'); return }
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
    pending: 'Aguardando pagamento',
    past_due: 'Pagamento em atraso',
    canceled: 'Cancelada',
    expired: 'Expirada',
  }

  return (
    <div className="space-y-7">
      {/* Situação atual */}
      <section className="rounded-2xl border border-border/70 bg-card p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-[11px] uppercase tracking-[0.16em] text-muted-foreground">Seu plano</p>
            <p className="mt-2 font-serif text-2xl text-forest">{subscription?.plan?.name ?? 'Gratuito'}</p>
            {subscription && (
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <Badge variant={subscription.status === 'active' ? 'success' : 'muted'}>
                  {statusLabel[subscription.status] ?? subscription.status}
                </Badge>
                {subscription.current_period_end && (
                  <span className="text-[13px] text-muted-foreground">
                    Renova em {new Date(subscription.current_period_end).toLocaleDateString('pt-BR')}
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

        {subscription?.status === 'pending' && subscription.checkout_url && (
          <div className="mt-5 rounded-xl border border-gold/30 bg-gold/[0.07] p-4">
            <p className="text-sm text-forest">
              Sua cobrança está aguardando pagamento. O acesso é liberado automaticamente após a confirmação.
            </p>
            <a
              href={subscription.checkout_url}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-3 inline-flex items-center gap-1.5 text-sm font-medium text-forest underline underline-offset-4"
            >
              Abrir página de pagamento <ExternalLink className="h-3.5 w-3.5" />
            </a>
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
          credenciais do Asaas sejam preenchidas.
        </div>
      )}

      {/* Planos */}
      <section>
        <h2 className="mb-5 font-serif text-base text-forest">Planos disponíveis</h2>
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          {plans.map((plan) => {
            const isCurrent = plan.tier === currentTier
            const isUpgrade = TIER_RANK[plan.tier] > TIER_RANK[currentTier]

            return (
              <div
                key={plan.id}
                className={cn(
                  'flex flex-col rounded-2xl border p-6 transition-all duration-300 ease-selah',
                  isCurrent ? 'border-forest bg-forest/[0.04]' : 'border-border/70 bg-card hover:border-forest/25',
                )}
              >
                <div className="mb-3 flex items-center justify-between gap-2">
                  <h3 className="font-serif text-[17px] text-forest">{plan.name}</h3>
                  {isCurrent && <Badge variant="success">Atual</Badge>}
                </div>

                <div className="flex items-baseline gap-1.5">
                  <span className="font-serif text-[1.75rem] leading-none text-forest">
                    {plan.price_cents === 0 ? 'R$ 0' : formatCurrency(plan.price_cents / 100)}
                  </span>
                  <span className="text-[13px] text-muted-foreground">/mês</span>
                </div>

                <ul className="mt-5 flex-1 space-y-2.5">
                  {plan.features.map((f) => (
                    <li key={f} className="flex items-start gap-2">
                      <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-gold" aria-hidden />
                      <span className="text-[13px] leading-relaxed text-forest/75">{f}</span>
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

      {/* Checkout */}
      <Dialog open={Boolean(selected)} onOpenChange={(open) => !open && setSelected(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Assinar {selected?.name}</DialogTitle>
            <DialogDescription>
              {selected && formatCurrency(selected.price_cents / 100)} por mês. Cancele quando quiser.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={startCheckout} className="space-y-5">
            <div className="space-y-2">
              <Label>Forma de pagamento</Label>
              <div className="grid grid-cols-2 gap-2">
                {([['PIX', 'PIX'], ['CREDIT_CARD', 'Cartão de crédito']] as const).map(([value, label]) => (
                  <button
                    key={value}
                    type="button"
                    onClick={() => setBillingType(value)}
                    className={cn(
                      'rounded-xl border px-4 py-3 text-sm transition-colors',
                      billingType === value
                        ? 'border-forest bg-forest/[0.05] font-medium text-forest'
                        : 'border-border text-muted-foreground hover:border-forest/25',
                    )}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="cpf">CPF ou CNPJ</Label>
              <Input
                id="cpf"
                value={cpfCnpj}
                onChange={(e) => setCpfCnpj(e.target.value)}
                placeholder="Apenas números"
                inputMode="numeric"
                required
              />
              <p className="text-xs text-muted-foreground">Exigido pelo provedor de pagamentos para emitir a cobrança.</p>
            </div>

            <Button type="submit" loading={loading} className="w-full" size="lg">
              Gerar cobrança
            </Button>

            <p className="text-center text-xs leading-relaxed text-muted-foreground">
              O acesso completo é liberado automaticamente assim que o pagamento for confirmado pelo provedor.
            </p>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
