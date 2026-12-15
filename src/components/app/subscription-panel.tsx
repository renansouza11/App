'use client'

import { useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Check, ExternalLink, Loader2, ShieldCheck } from 'lucide-react'
import { toast } from 'sonner'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { tokenizeCard } from '@/lib/payments/appmax-browser'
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
  const formRef = useRef<HTMLFormElement>(null)
  const [selected, setSelected] = useState<Plan | null>(null)
  const [loading, setLoading] = useState(false)
  const [canceling, setCanceling] = useState(false)

  async function startCheckout(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const form = formRef.current
    if (!selected || !form) return

    const data = new FormData(form)
    const holderName = String(data.get('card-holder-name') ?? '')
    const documentNumber = String(data.get('document-number') ?? '')
    const phone = String(data.get('phone') ?? '')

    setLoading(true)
    try {
      /*
       * O cartão é tokenizado aqui, no navegador: número, validade e CVV vão
       * direto para a Appmax e nunca passam pelo SELAH. O que segue para a
       * nossa API é só o token e o IP coletado pelo script.
       */
      const { token, ip } = await tokenizeCard(form)

      const response = await fetch('/api/pagamentos/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          planId: selected.id,
          cardToken: token,
          holderName,
          documentNumber,
          phone,
          ip,
        }),
      })
      const result = await response.json()

      if (!response.ok) {
        toast.error(result.error ?? 'Não foi possível iniciar o pagamento.')
        return
      }

      if (result.status === 'challenge' && result.challengeUrl) {
        toast.info('Seu banco pediu uma confirmação extra.', {
          description: 'Abrimos a autenticação em uma nova aba.',
        })
        window.open(result.challengeUrl, '_blank', 'noopener,noreferrer')
      } else {
        toast.success('Pagamento enviado.', {
          description: 'O acesso é liberado assim que a cobrança for confirmada.',
        })
      }

      form.reset()
      setSelected(null)
      router.refresh()
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Falha de conexão. Tente novamente.')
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
    pending: 'Aguardando confirmação',
    past_due: 'Pagamento em atraso',
    canceled: 'Cancelada',
    expired: 'Expirada',
  }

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
              {subscription.checkout_url
                ? 'Seu banco pediu uma confirmação extra para esta cobrança. Conclua a autenticação para finalizar.'
                : 'Sua cobrança está em análise. O acesso é liberado automaticamente após a confirmação.'}
            </p>
            {subscription.checkout_url && (
              <a
                href={subscription.checkout_url}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-3 inline-flex items-center gap-1.5 text-sm font-medium text-ink underline underline-offset-4"
              >
                Concluir autenticação do banco <ExternalLink className="h-3.5 w-3.5" />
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
          credenciais da Appmax sejam preenchidas.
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

      {/* Checkout */}
      <Dialog open={Boolean(selected)} onOpenChange={(open) => !open && setSelected(null)}>
        <DialogContent className="max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Assinar {selected?.name}</DialogTitle>
            <DialogDescription>
              {selected && formatCurrency(selected.price_cents / 100)} por mês, no cartão de crédito. Cancele quando
              quiser, em um clique.
            </DialogDescription>
          </DialogHeader>

          {/*
            Os `name` dos campos de cartão são exatamente os que o Appmax JS
            procura: card-number, card-holder-name, exp-month, exp-year, cvv.
            Não renomeie — o script não encontra os campos com outro nome.

            Nada aqui é enviado ao SELAH: o script lê o formulário, fala direto
            com a Appmax e nos devolve só um token.
          */}
          <form ref={formRef} onSubmit={startCheckout} className="space-y-4" autoComplete="on">
            <div className="space-y-1.5">
              <Label htmlFor="card-number">Número do cartão</Label>
              <Input
                id="card-number"
                name="card-number"
                inputMode="numeric"
                autoComplete="cc-number"
                placeholder="0000 0000 0000 0000"
                required
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="card-holder-name">Nome impresso no cartão</Label>
              <Input
                id="card-holder-name"
                name="card-holder-name"
                autoComplete="cc-name"
                placeholder="Como aparece no cartão"
                required
              />
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="exp-month">Mês</Label>
                <Input
                  id="exp-month"
                  name="exp-month"
                  inputMode="numeric"
                  autoComplete="cc-exp-month"
                  placeholder="MM"
                  maxLength={2}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="exp-year">Ano</Label>
                <Input
                  id="exp-year"
                  name="exp-year"
                  inputMode="numeric"
                  autoComplete="cc-exp-year"
                  placeholder="AAAA"
                  maxLength={4}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="cvv">CVV</Label>
                <Input
                  id="cvv"
                  name="cvv"
                  inputMode="numeric"
                  autoComplete="cc-csc"
                  placeholder="000"
                  maxLength={4}
                  required
                />
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="document-number">CPF do titular</Label>
                <Input
                  id="document-number"
                  name="document-number"
                  inputMode="numeric"
                  placeholder="000.000.000-00"
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="phone">Telefone com DDD</Label>
                <Input
                  id="phone"
                  name="phone"
                  inputMode="tel"
                  autoComplete="tel"
                  placeholder="(00) 00000-0000"
                  required
                />
              </div>
            </div>

            <p className="flex items-start gap-2 rounded-2xl bg-sun-100 p-4 text-[13px] leading-relaxed text-ink/80">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-sun-600" aria-hidden />
              <span>
                Os dados do cartão são enviados cifrados direto para a Appmax, nossa processadora de pagamentos, e não
                são guardados pelo SELAH. O CPF e o telefone são exigidos por ela para a cobrança.
              </span>
            </p>

            <Button type="submit" loading={loading} className="w-full" size="lg">
              Pagar {selected && formatCurrency(selected.price_cents / 100)}
            </Button>

            <p className="text-center text-xs leading-relaxed text-muted-foreground">
              O acesso completo é liberado automaticamente assim que a cobrança for confirmada.
            </p>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
