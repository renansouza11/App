import { NextResponse, type NextRequest } from 'next/server'
import { createAdminClient } from '@/lib/supabase/admin'
import {
  AppmaxError,
  cancelSubscription,
  createSubscription,
  getOrder,
  hasWebhookSecret,
  isAppmaxConfigured,
  readSelahMetadata,
  verifyWebhookSignature,
} from '@/lib/payments/appmax'
import type { SubscriptionStatus } from '@/types/database'

export const runtime = 'nodejs'
export const maxDuration = 60

/**
 * Webhook da Appmax.
 *
 * Esta rota é a ÚNICA fonte de verdade sobre pagamento. O frontend nunca libera
 * acesso por conta própria: o checkout devolve "em análise" e quem promove a
 * assinatura a `active` é este arquivo.
 *
 * VERIFICAÇÃO DE ASSINATURA
 * -------------------------
 * Diferente do Mercado Pago, aqui a fórmula é documentada e implementável:
 * `Signature = hex(HMAC-SHA256(segredo, corpo cru))`. Por isso conferimos de
 * verdade — e recusamos com 401 o que não confere, sem processar.
 *
 * O header só é enviado se o app tiver segredo cadastrado no painel. Se
 * APPMAX_WEBHOOK_SECRET não estiver definido no servidor, esta rota responde
 * 503 em vez de aceitar tudo: um webhook sem verificação seria um endpoint
 * público capaz de liberar acesso pago.
 *
 * PRAZO DE RESPOSTA
 * -----------------
 * A Appmax espera 200 em até 5 segundos e reentrega 4 vezes no total (na hora,
 * +10s, +100s, +1000s); depois descarta sem avisar. A documentação sugere
 * responder antes de processar, mas uma rota serverless não pode responder e
 * continuar trabalhando com garantia — a execução é encerrada junto com a
 * resposta. Então processamos antes de responder e mantemos o caminho curto.
 *
 * Se estourar o prazo, a reentrega resolve: todo efeito aqui é idempotente, e
 * a criação da assinatura recorrente é protegida pelo próprio
 * `provider_subscription_id` já gravado, não por um registro de evento.
 *
 * ORDEM DOS EVENTOS
 * -----------------
 * Não é garantida. Por isso, antes de liberar acesso, relemos o pedido na API
 * ("always check the current state of the resource") e, nas transições de
 * período, nunca encurtamos um período já concedido.
 */

/** Eventos de pedido que indicam pagamento confirmado. */
const ORDER_PAID_EVENTS = new Set([
  'order_approved',
  'order_paid',
  'order_integrated',
  'order_paid_by_pix',
  'order_authorized',
  'order_authorized_with_delay',
  'payment_authorized_with_delay',
])

/** Eventos de pedido que indicam recusa da cobrança. */
const ORDER_FAILED_EVENTS = new Set(['payment_not_authorized', 'order_refused_by_risk'])

/** Eventos que encerram o acesso pago: dinheiro devolvido ou perdido. */
const ORDER_REVERSED_EVENTS = new Set([
  'order_refund',
  'order_partial_refund',
  'order_chargeback_lost',
])

/**
 * Status de pedido que contamos como pago.
 *
 * A documentação não publica a lista fechada; os exemplos trazem "aprovado",
 * "integrado" e "aguardando_pagamento". Qualquer valor fora desta lista é
 * tratado como NÃO pago — o lado seguro do erro é não liberar acesso.
 */
const PAID_ORDER_STATUS = new Set(['aprovado', 'integrado', 'pago'])

interface WebhookEnvelope {
  event?: string
  event_type?: string
  data?: Record<string, unknown>
}

function addMonth(from: Date = new Date()) {
  const date = new Date(from)
  date.setMonth(date.getMonth() + 1)
  return date
}

function asText(value: unknown): string | null {
  if (typeof value === 'string' && value.trim()) return value.trim()
  if (typeof value === 'number' && Number.isFinite(value)) return String(value)
  return null
}

export async function POST(request: NextRequest) {
  if (!hasWebhookSecret()) {
    return NextResponse.json(
      { error: 'Webhook sem segredo configurado; recusando por segurança.' },
      { status: 503 },
    )
  }
  if (!isAppmaxConfigured()) {
    // Sem credencial não há como reler o pedido, e sem reler não liberamos nada.
    return NextResponse.json({ error: 'Webhook não configurado.' }, { status: 503 })
  }

  // O corpo CRU, antes de qualquer parse: é sobre ele que o HMAC é calculado.
  const rawBody = await request.text()

  if (!verifyWebhookSignature(rawBody, request.headers.get('signature'))) {
    return NextResponse.json({ error: 'Assinatura inválida.' }, { status: 401 })
  }

  let envelope: WebhookEnvelope
  try {
    envelope = JSON.parse(rawBody) as WebhookEnvelope
  } catch {
    return NextResponse.json({ error: 'Corpo inválido.' }, { status: 400 })
  }

  const event = envelope.event
  const data = envelope.data ?? {}
  if (!event) return NextResponse.json({ error: 'Evento sem nome.' }, { status: 400 })

  const orderId = asText(data.order_id) ?? asText(data.id)
  const subscriptionId = asText(data.subscription_id) ?? asText(data.uuid)
  const { familyId, planId } = readSelahMetadata(data.metadata ?? data.order_metadata)

  const admin = createAdminClient()

  /*
   * Idempotência, com as chaves que a própria Appmax sugere: pedidos por
   * `order_id + event`, assinaturas por `event + subscription_id + order_id`.
   */
  const eventId = subscriptionId
    ? `appmax:${event}:${subscriptionId}:${orderId ?? 'sem-pedido'}`
    : `appmax:${event}:${orderId ?? 'sem-pedido'}`

  const seen = await admin
    .from('payment_events')
    .select('id, processed_at')
    .eq('event_id', eventId)
    .maybeSingle()

  /*
   * Falha de banco NÃO pode virar "evento ignorado". Devolvemos 502 para que a
   * Appmax reentregue; engolir o erro aqui perderia uma confirmação de
   * pagamento em silêncio, e o assinante ficaria pagando sem acesso.
   */
  if (seen.error) {
    return NextResponse.json({ error: 'Banco indisponível ao conferir o evento.' }, { status: 502 })
  }

  if (seen.data?.processed_at) {
    return NextResponse.json({ received: true, duplicated: true })
  }

  const stored = await admin
    .from('payment_events')
    .upsert(
      {
        provider: 'appmax',
        event_id: eventId,
        event_type: event,
        payload: envelope as unknown as Record<string, unknown>,
      },
      { onConflict: 'event_id' },
    )
    .select('id')
    .maybeSingle()

  if (stored.error || !stored.data) {
    return NextResponse.json({ error: 'Banco indisponível ao registrar o evento.' }, { status: 502 })
  }

  const eventRow = stored.data

  const settle = async (extra: Record<string, unknown> = {}) => {
    await admin
      .from('payment_events')
      .update({ processed_at: new Date().toISOString(), ...extra })
      .eq('id', eventRow.id)
  }

  // -------------------------------------------------------------------------
  // Qual assinatura este evento afeta
  // -------------------------------------------------------------------------
  /*
   * Três caminhos, nesta ordem de confiabilidade: o id da assinatura, o id do
   * pedido e, por último, os nossos metadados. Nenhum deles adivinha: se os
   * três falharem, o evento é ignorado em vez de atingir a família errada.
   */
  let subscription: Record<string, unknown> | null = null
  let lookupFailed = false

  if (subscriptionId) {
    const found = await admin
      .from('subscriptions')
      .select('*')
      .eq('provider', 'appmax')
      .eq('provider_subscription_id', subscriptionId)
      .maybeSingle()
    if (found.error) lookupFailed = true
    subscription = found.data
  }

  if (!subscription && !lookupFailed && orderId) {
    const found = await admin
      .from('subscriptions')
      .select('*')
      .eq('provider', 'appmax')
      .eq('provider_order_id', orderId)
      .maybeSingle()
    if (found.error) lookupFailed = true
    subscription = found.data
  }

  if (!subscription && !lookupFailed && familyId && planId) {
    const found = await admin
      .from('subscriptions')
      .select('*')
      .eq('provider', 'appmax')
      .eq('family_id', familyId)
      .eq('plan_id', planId)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle()
    if (found.error) lookupFailed = true
    subscription = found.data
  }

  /*
   * Mesma regra de novo: "não achei" e "não consegui procurar" são coisas
   * diferentes. A segunda vira 502 e reentrega, nunca um evento dado por
   * resolvido.
   */
  if (lookupFailed) {
    return NextResponse.json(
      { error: 'Banco indisponível ao localizar a assinatura.' },
      { status: 502 },
    )
  }

  if (!subscription) {
    await settle()
    return NextResponse.json({ received: true, ignored: 'assinatura desconhecida' })
  }

  const row = subscription as {
    id: string
    user_id: string
    plan_id: string
    pending_plan_id: string | null
    status: SubscriptionStatus
    current_period_end: string | null
    provider_order_id: string | null
    provider_subscription_id: string | null
  }

  /*
   * Se uma troca de plano está estacionada nesta linha e é este pedido que a
   * paga, o plano que vale daqui em diante é o de destino.
   */
  const pendingChange =
    row.pending_plan_id !== null &&
    row.pending_plan_id !== row.plan_id &&
    (orderId === null || orderId === row.provider_order_id)
  const effectivePlanId = pendingChange ? (row.pending_plan_id as string) : row.plan_id

  // -------------------------------------------------------------------------
  // O que fazer com o evento
  // -------------------------------------------------------------------------
  let status: SubscriptionStatus | null = null
  const patch: Record<string, unknown> = {}
  /*
   * Marca que a assinatura recorrente foi criada na Appmax NESTA execução.
   * Serve para decidir se vale pedir reentrega quando a gravação final falha:
   * pedir reentrega depois de ter criado a recorrência faria uma segunda ser
   * criada, e o assinante seria cobrado duas vezes por mês.
   */
  let recurrenceCreated = false

  /** Estende o período pago sem nunca encurtar um já concedido. */
  function grantMonth() {
    const current = row.current_period_end ? new Date(row.current_period_end) : null
    const base = current && current.getTime() > Date.now() ? current : new Date()
    patch.current_period_start = new Date().toISOString()
    patch.current_period_end = addMonth(base).toISOString()
    patch.canceled_at = null
  }

  if (ORDER_PAID_EVENTS.has(event)) {
    /*
     * Releitura obrigatória. A assinatura do webhook já prova que a mensagem é
     * da Appmax, mas não prova que o estado atual do pedido ainda é esse: os
     * eventos podem chegar fora de ordem, e um estorno posterior pode já ter
     * acontecido.
     */
    const confirmOrderId = orderId ?? row.provider_order_id
    if (!confirmOrderId) {
      await settle()
      return NextResponse.json({ received: true, ignored: 'evento de pedido sem order_id' })
    }

    try {
      const order = await getOrder(confirmOrderId)
      const orderStatus = (order.status ?? '').toLowerCase()
      if (!PAID_ORDER_STATUS.has(orderStatus)) {
        await settle({ subscription_id: row.id })
        return NextResponse.json({
          received: true,
          ignored: `pedido não está pago na releitura (status: ${orderStatus || 'desconhecido'})`,
        })
      }
    } catch (error) {
      /*
       * Falha ao reler: NÃO confirmamos o processamento e devolvemos 502 de
       * propósito, para que a reentrega aconteça. Melhor reprocessar depois do
       * que decidir acesso sem saber o estado real.
       */
      const detail = error instanceof AppmaxError ? error.message : 'erro desconhecido'
      return NextResponse.json(
        { error: `Não foi possível reler o pedido na Appmax: ${detail}` },
        { status: 502 },
      )
    }

    status = 'active'
    grantMonth()
    patch.provider_order_id = confirmOrderId
    patch.checkout_url = null

    /*
     * Troca de plano paga: só agora o plano de destino passa a valer. Até este
     * ponto o assinante seguia com o acesso do plano antigo, que é o que ele
     * tinha de fato pago.
     */
    if (pendingChange) {
      patch.plan_id = effectivePlanId
      patch.pending_plan_id = null
    }

    /*
     * Numa troca, a recorrência antiga precisa morrer antes de a nova nascer,
     * senão as duas cobram no mês seguinte. Cancelamos primeiro; se o
     * cancelamento falhar, NÃO criamos a nova — um mês no plano antigo é bem
     * menos grave do que duas cobranças.
     */
    let recurrenceSlotFree = !row.provider_subscription_id

    if (pendingChange && row.provider_subscription_id) {
      try {
        await cancelSubscription(row.provider_subscription_id)
        patch.provider_subscription_id = null
        recurrenceSlotFree = true
      } catch (error) {
        console.error(
          `[appmax] troca de plano: falha ao cancelar a recorrência ${row.provider_subscription_id}`,
          error instanceof AppmaxError ? error.message : error,
        )
      }
    }

    /*
     * Fase 2 da recorrência: a assinatura da Appmax só pode ser criada a partir
     * de um pedido já aprovado, então é aqui — e não no checkout — que ela
     * nasce. O guarda contra duplicata é o próprio campo já gravado, que é
     * escrito imediatamente após a criação.
     */
    if (recurrenceSlotFree) {
      const planRow = await admin
        .from('plans')
        .select('provider_product_id')
        .eq('id', effectivePlanId)
        .maybeSingle()

      const productId = (planRow.data as { provider_product_id: string | null } | null)
        ?.provider_product_id

      if (productId) {
        try {
          const created = await createSubscription({
            orderId: Number(confirmOrderId),
            providerProductId: productId,
          })
          patch.provider_subscription_id = String(created.id)
          recurrenceCreated = true
        } catch (error) {
          /*
           * A cobrança do mês foi paga: o acesso é devido e vai ser liberado de
           * qualquer forma. O que falhou foi só a renovação automática. Não
           * devolvemos erro (isso faria a Appmax reentregar e nos levaria a
           * tentar criar de novo), mas registramos no evento para que a falha
           * apareça no painel em vez de sumir.
           */
          patch.billing_type = 'CREDIT_CARD_SEM_RECORRENCIA'
          await admin.from('notifications').insert({
            user_id: row.user_id,
            title: 'Renovação automática pendente',
            body: 'Seu pagamento foi confirmado e o acesso está liberado. A renovação automática não pôde ser configurada; vamos avisar quando estiver tudo certo.',
            kind: 'warning',
            action_url: '/app/assinatura',
          })
          console.error(
            '[appmax] falha ao criar assinatura recorrente',
            error instanceof AppmaxError ? error.message : error,
          )
        }
      } else {
        /*
         * Sem produto cadastrado no painel não há como criar a recorrência. A
         * primeira cobrança vale, mas não vai renovar sozinha — e isso precisa
         * ser visível, não silencioso.
         */
        patch.billing_type = 'CREDIT_CARD_SEM_RECORRENCIA'
        console.error(
          `[appmax] plano ${effectivePlanId} sem provider_product_id: recorrência não criada`,
        )
      }
    }
  } else if (ORDER_FAILED_EVENTS.has(event)) {
    /*
     * Cobrança recusada. Se era uma troca de plano, ela simplesmente não
     * acontece: limpamos o destino e o plano antigo continua valendo, com o
     * acesso intacto. Numa assinatura nova, a linha continua `pending`.
     */
    if (pendingChange) patch.pending_plan_id = null
    if (row.status === 'pending') status = 'pending'
    patch.checkout_url = null
  } else if (ORDER_REVERSED_EVENTS.has(event)) {
    status = 'canceled'
    patch.canceled_at = new Date().toISOString()
  } else if (event === 'subscription_created') {
    if (subscriptionId) patch.provider_subscription_id = subscriptionId
    status = 'active'
  } else if (event === 'subscription_charge_success') {
    status = 'active'
    grantMonth()
  } else if (event === 'subscription_charge_failed') {
    status = 'past_due'
  } else if (event === 'subscription_paused') {
    status = 'past_due'
  } else if (event === 'subscription_resumed') {
    status = 'active'
  } else if (event === 'subscription_cancelation') {
    // Grafia conforme a documentação: um "l" só.
    status = 'canceled'
    patch.canceled_at = new Date().toISOString()
  } else {
    await settle({ subscription_id: row.id })
    return NextResponse.json({ received: true, ignored: `evento não tratado: ${event}` })
  }

  if (status || Object.keys(patch).length > 0) {
    const { error: updateError } = await admin
      .from('subscriptions')
      .update({ ...(status ? { status } : {}), ...patch })
      .eq('id', row.id)

    /*
     * Esta é a gravação que libera (ou retira) o acesso. Se ela falhar, o
     * evento NÃO foi processado — 502, para que a Appmax reentregue. Confirmar
     * aqui deixaria a assinatura parada em 'pending' para sempre.
     *
     * Reentrega é segura: `patch.provider_subscription_id` já foi gravado
     * junto nesta mesma chamada quando a recorrência foi criada, então, se a
     * gravação falhou, ela não foi criada ou será reaproveitada pelo guarda.
     */
    if (updateError) {
      /*
       * Exceção: se a recorrência acabou de ser criada na Appmax, pedir
       * reentrega criaria uma segunda — cobrança dupla. Nesse caso confirmamos
       * o recebimento e deixamos o conserto para o evento
       * `subscription_created`, que chega com o order_id e reencontra esta
       * mesma linha pelo `provider_order_id`.
       */
      if (recurrenceCreated) {
        console.error(
          `[appmax] recorrência criada mas não gravada na assinatura ${row.id}:`,
          updateError.message,
        )
        return NextResponse.json({
          received: true,
          warning: 'recorrência criada; gravação pendente de conserto pelo evento subscription_created',
        })
      }

      return NextResponse.json(
        { error: 'Banco indisponível ao atualizar a assinatura.' },
        { status: 502 },
      )
    }
  }

  // Avisamos o assinante só quando o acesso muda de verdade, e sem pressão.
  const changed = status !== null && status !== row.status
  if (changed && (status === 'active' || status === 'past_due')) {
    await admin.from('notifications').insert({
      user_id: row.user_id,
      title: status === 'active' ? 'Assinatura ativa' : 'Pagamento em atraso',
      body:
        status === 'active'
          ? 'Seu pagamento foi confirmado e o acesso completo está liberado.'
          : 'Não identificamos o pagamento desta renovação. Regularize para manter o acesso.',
      kind: status === 'active' ? 'success' : 'warning',
      action_url: '/app/assinatura',
    })
  }

  await settle({ subscription_id: row.id })

  return NextResponse.json({ received: true, status: status ?? 'sem mudança de status' })
}

/** Verificação manual da URL. A Appmax notifica por POST. */
export async function GET() {
  return NextResponse.json({ ok: true, service: 'selah-appmax-webhook' })
}
