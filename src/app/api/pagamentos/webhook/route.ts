import { NextResponse, type NextRequest } from 'next/server'
import { createAdminClient } from '@/lib/supabase/admin'
import type { SubscriptionStatus } from '@/types/database'

export const runtime = 'nodejs'

/**
 * Webhook do Asaas.
 *
 * Esta rota é a ÚNICA fonte de verdade sobre o status de pagamento.
 * O frontend nunca libera acesso por conta própria.
 *
 * Segurança:
 *   • exige o token definido em ASAAS_WEBHOOK_TOKEN, enviado pelo Asaas no
 *     cabeçalho `asaas-access-token` (configure no painel: Integrações > Webhooks);
 *   • registra cada evento em payment_events com `event_id` único — reentregas
 *     do mesmo evento são ignoradas (idempotência);
 *   • responde 200 mesmo em evento desconhecido, para o Asaas não reenfileirar.
 */

/** Eventos que liberam acesso. */
const ACTIVATING = new Set([
  'PAYMENT_CONFIRMED',
  'PAYMENT_RECEIVED',
  'PAYMENT_RECEIVED_IN_CASH',
])

/** Eventos que colocam a assinatura em atraso. */
const PAST_DUE = new Set(['PAYMENT_OVERDUE', 'PAYMENT_DUNNING_REQUESTED'])

/** Eventos que encerram o acesso. */
const TERMINATING = new Set([
  'PAYMENT_DELETED',
  'PAYMENT_REFUNDED',
  'PAYMENT_CHARGEBACK_REQUESTED',
  'SUBSCRIPTION_DELETED',
])

interface AsaasWebhookBody {
  id?: string
  event?: string
  payment?: {
    id?: string
    subscription?: string
    externalReference?: string
    billingType?: string
    value?: number
    dueDate?: string
    confirmedDate?: string
  }
  subscription?: {
    id?: string
    externalReference?: string
    nextDueDate?: string
  }
}

function addMonth(from: Date = new Date()) {
  const date = new Date(from)
  date.setMonth(date.getMonth() + 1)
  return date
}

export async function POST(request: NextRequest) {
  const expectedToken = process.env.ASAAS_WEBHOOK_TOKEN
  if (!expectedToken) {
    // Sem token configurado, recusamos tudo em vez de aceitar às cegas.
    return NextResponse.json({ error: 'Webhook não configurado.' }, { status: 503 })
  }

  const receivedToken = request.headers.get('asaas-access-token')
  if (receivedToken !== expectedToken) {
    return NextResponse.json({ error: 'Token inválido.' }, { status: 401 })
  }

  let body: AsaasWebhookBody
  try {
    body = (await request.json()) as AsaasWebhookBody
  } catch {
    return NextResponse.json({ error: 'Corpo inválido.' }, { status: 400 })
  }

  const eventType = body.event
  if (!eventType) return NextResponse.json({ error: 'Evento ausente.' }, { status: 400 })

  const admin = createAdminClient()

  // Idempotência: o mesmo event id nunca é processado duas vezes.
  const eventId = body.id ?? `${eventType}:${body.payment?.id ?? body.subscription?.id ?? crypto.randomUUID()}`
  const { data: alreadySeen } = await admin
    .from('payment_events')
    .select('id, processed_at')
    .eq('event_id', eventId)
    .maybeSingle()

  if (alreadySeen?.processed_at) {
    return NextResponse.json({ received: true, duplicated: true })
  }

  const { data: eventRow } = await admin
    .from('payment_events')
    .upsert({ provider: 'asaas', event_id: eventId, event_type: eventType, payload: body }, { onConflict: 'event_id' })
    .select('id')
    .maybeSingle()

  const providerSubscriptionId = body.payment?.subscription ?? body.subscription?.id
  if (!providerSubscriptionId) {
    // Evento sem assinatura (cobrança avulsa). Nada a fazer, mas confirmamos o recebimento.
    if (eventRow) await admin.from('payment_events').update({ processed_at: new Date().toISOString() }).eq('id', eventRow.id)
    return NextResponse.json({ received: true, ignored: 'sem assinatura associada' })
  }

  const { data: subscription } = await admin
    .from('subscriptions')
    .select('*')
    .eq('provider_subscription_id', providerSubscriptionId)
    .maybeSingle()

  if (!subscription) {
    if (eventRow) await admin.from('payment_events').update({ processed_at: new Date().toISOString() }).eq('id', eventRow.id)
    return NextResponse.json({ received: true, ignored: 'assinatura desconhecida' })
  }

  let status: SubscriptionStatus | null = null
  const patch: Record<string, unknown> = {}

  if (ACTIVATING.has(eventType)) {
    status = 'active'
    patch.current_period_start = new Date().toISOString()
    patch.current_period_end = addMonth().toISOString()
    patch.canceled_at = null
    if (body.payment?.id) patch.last_payment_id = body.payment.id
    if (body.payment?.billingType) patch.billing_type = body.payment.billingType
  } else if (PAST_DUE.has(eventType)) {
    status = 'past_due'
  } else if (TERMINATING.has(eventType)) {
    status = 'canceled'
    patch.canceled_at = new Date().toISOString()
  }

  if (status) {
    await admin
      .from('subscriptions')
      .update({ status, ...patch })
      .eq('id', subscription.id)

    // Avisa o assinante sobre mudanças que afetam o acesso.
    if (status === 'active' || status === 'past_due') {
      await admin.from('notifications').insert({
        user_id: subscription.user_id,
        title: status === 'active' ? 'Assinatura ativa' : 'Pagamento em atraso',
        body:
          status === 'active'
            ? 'Seu pagamento foi confirmado e o acesso completo está liberado.'
            : 'Não identificamos o pagamento desta renovação. Regularize para manter o acesso.',
        kind: status === 'active' ? 'success' : 'warning',
        action_url: '/app/assinatura',
      })
    }
  }

  if (eventRow) {
    await admin
      .from('payment_events')
      .update({ processed_at: new Date().toISOString(), subscription_id: subscription.id })
      .eq('id', eventRow.id)
  }

  return NextResponse.json({ received: true, status: status ?? 'ignorado' })
}

/** O Asaas valida a URL com um GET antes de ativar o webhook. */
export async function GET() {
  return NextResponse.json({ ok: true, service: 'selah-asaas-webhook' })
}
