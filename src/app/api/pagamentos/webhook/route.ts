import { NextResponse, type NextRequest } from 'next/server'
import { createAdminClient } from '@/lib/supabase/admin'
import {
  MercadoPagoError,
  getAuthorizedPayment,
  getPayment,
  getSubscription,
  isMercadoPagoConfigured,
  type PreapprovalStatus,
} from '@/lib/payments/mercadopago'
import type { SubscriptionStatus } from '@/types/database'

export const runtime = 'nodejs'

/**
 * Webhook do Mercado Pago.
 *
 * Esta rota é a ÚNICA fonte de verdade sobre o status de pagamento. O frontend
 * nunca libera acesso por conta própria.
 *
 * POR QUE NÃO HÁ VALIDAÇÃO DE ASSINATURA HMAC AQUI
 * ------------------------------------------------
 * O Mercado Pago envia um header `x-signature` no formato `ts=...,v1=...`, mas:
 *
 *   1. a documentação pública não publica o template exato que deve ser
 *      montado antes do hash, nem o algoritmo — só diz "compare a chave";
 *   2. o segredo configurável no painel é declarado como indisponível para
 *      Assinaturas;
 *   3. não existe campo `notification_url` em `POST /preapproval` — a URL é
 *      configurada na aplicação, no painel, e não por assinatura.
 *
 * Escrever a validação de memória daria um dos dois piores resultados: recusar
 * toda notificação legítima, ou aceitar forjadas achando que estão conferidas.
 * Então não escrevemos.
 *
 * A SEGURANÇA VEM DE OUTRO LUGAR, e é mais forte
 * ----------------------------------------------
 * A notificação do Mercado Pago **não carrega status** — só um `type` e um id.
 * Nós relemos o recurso na API com o nosso próprio access token e decidimos
 * pelo que a API responde, nunca pelo corpo recebido.
 *
 * O efeito: uma notificação forjada só consegue nos fazer reler um recurso que
 * já é nosso. Ela não consegue liberar acesso, porque o status vem de uma
 * chamada autenticada que o atacante não controla. Reenvios também são
 * inofensivos, porque gravamos estado absoluto, não incrementos.
 *
 * Defesa adicional, opcional: se MERCADOPAGO_WEBHOOK_TOKEN estiver definido,
 * exigimos o mesmo valor em `?token=` na URL cadastrada no painel. É um
 * segredo que está sob o nosso controle, ao contrário do HMAC deles.
 */

interface NotificationBody {
  id?: number | string
  type?: string
  topic?: string
  action?: string
  live_mode?: boolean
  api_version?: string
  user_id?: number | string
  date_created?: string
  data?: { id?: number | string }
}

function addMonth(from: Date = new Date()) {
  const date = new Date(from)
  date.setMonth(date.getMonth() + 1)
  return date
}

/**
 * O id do recurso chega no corpo em `data.id`, mas os exemplos de SDK do
 * próprio Mercado Pago leem da query (`data.id` ou `data_id`), e o IPN antigo
 * usa `topic`/`id`. Aceitamos as três formas.
 */
function readNotification(request: NextRequest, body: NotificationBody) {
  const q = request.nextUrl.searchParams
  const type = body.type ?? body.topic ?? q.get('type') ?? q.get('topic') ?? null
  const resourceId =
    body.data?.id ?? q.get('data.id') ?? q.get('data_id') ?? q.get('id') ?? null
  return {
    type,
    resourceId: resourceId === null ? null : String(resourceId),
    notificationId: body.id === undefined ? null : String(body.id),
    action: body.action ?? null,
  }
}

/**
 * Mapeia o status do preapproval para o nosso enum.
 *
 *   authorized → active     meio de pagamento válido, cobranças acontecendo
 *   pending    → pending    ainda falta o assinante autorizar no checkout
 *   paused     → past_due   cobranças suspensas; o acesso pago não se sustenta
 *   cancelled  → canceled   encerrada, irreversível segundo a documentação
 */
function mapPreapprovalStatus(status: PreapprovalStatus): SubscriptionStatus {
  switch (status) {
    case 'authorized':
      return 'active'
    case 'paused':
      return 'past_due'
    case 'cancelled':
      return 'canceled'
    default:
      return 'pending'
  }
}

export async function POST(request: NextRequest) {
  // Defesa opcional sob nosso controle. Só exigimos se estiver configurada.
  const expectedToken = process.env.MERCADOPAGO_WEBHOOK_TOKEN
  if (expectedToken && request.nextUrl.searchParams.get('token') !== expectedToken) {
    return NextResponse.json({ error: 'Token inválido.' }, { status: 401 })
  }

  if (!isMercadoPagoConfigured()) {
    // Sem credencial não há como reler o recurso, e sem reler não liberamos nada.
    return NextResponse.json({ error: 'Webhook não configurado.' }, { status: 503 })
  }

  let body: NotificationBody = {}
  try {
    const text = await request.text()
    if (text) body = JSON.parse(text) as NotificationBody
  } catch {
    return NextResponse.json({ error: 'Corpo inválido.' }, { status: 400 })
  }

  const { type, resourceId, notificationId, action } = readNotification(request, body)
  if (!type || !resourceId) {
    return NextResponse.json({ error: 'Notificação sem tipo ou sem id.' }, { status: 400 })
  }

  const admin = createAdminClient()

  /*
   * Idempotência. A notificação traz um id próprio; quando falta, derivamos uma
   * chave do tipo mais o recurso mais a ação, para que a mesma notificação
   * reentregue não seja processada de novo.
   */
  const eventId = notificationId
    ? `mp:${notificationId}`
    : `mp:${type}:${resourceId}:${action ?? 'sem-acao'}`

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
    .upsert(
      {
        provider: 'mercadopago',
        event_id: eventId,
        event_type: action ? `${type}.${action}` : type,
        payload: { body, query: Object.fromEntries(request.nextUrl.searchParams) },
      },
      { onConflict: 'event_id' },
    )
    .select('id')
    .maybeSingle()

  const settle = async (extra: Record<string, unknown> = {}) => {
    if (eventRow) {
      await admin
        .from('payment_events')
        .update({ processed_at: new Date().toISOString(), ...extra })
        .eq('id', eventRow.id)
    }
  }

  /*
   * Releitura na API. Daqui em diante, o que vale é o que o Mercado Pago
   * responde — nunca o corpo da notificação.
   */
  let preapprovalId: string | null = null
  let status: SubscriptionStatus | null = null
  const patch: Record<string, unknown> = {}

  try {
    if (type === 'subscription_preapproval') {
      const preapproval = await getSubscription(resourceId)
      preapprovalId = preapproval.id
      status = mapPreapprovalStatus(preapproval.status)
      if (preapproval.payer_id) patch.provider_customer_id = String(preapproval.payer_id)
      if (status === 'canceled') patch.canceled_at = new Date().toISOString()
    } else if (type === 'subscription_authorized_payment') {
      const charge = await getAuthorizedPayment(resourceId)
      preapprovalId = charge.preapproval_id ?? null
      const paymentStatus = charge.payment?.status ?? charge.status
      if (paymentStatus === 'approved') {
        status = 'active'
        patch.current_period_start = new Date().toISOString()
        patch.current_period_end = addMonth().toISOString()
        patch.canceled_at = null
        if (charge.payment?.id) patch.last_payment_id = String(charge.payment.id)
      } else if (paymentStatus === 'rejected' || paymentStatus === 'cancelled') {
        status = 'past_due'
      }
    } else if (type === 'payment') {
      const payment = await getPayment(resourceId)
      /*
       * A ligação com a família vem da referência externa que nós mesmos
       * gravamos ao criar a assinatura: "<family_id>:<plan_id>". Sem ela, ou
       * com ela em formato inesperado, não adivinhamos: ignoramos o evento.
       * Vincular pelo primeiro registro que aparecesse liberaria acesso para a
       * família errada.
       */
      const [familyId, planId] = (payment.external_reference ?? '').split(':')
      if (familyId && planId) {
        const { data: found } = await admin
          .from('subscriptions')
          .select('provider_subscription_id')
          .eq('provider', 'mercadopago')
          .eq('family_id', familyId)
          .eq('plan_id', planId)
          .not('provider_subscription_id', 'is', null)
          .order('created_at', { ascending: false })
          .limit(1)
          .maybeSingle()
        preapprovalId = found?.provider_subscription_id ?? null
      }
      if (payment.status === 'approved' && preapprovalId) {
        status = 'active'
        patch.current_period_start = new Date().toISOString()
        patch.current_period_end = addMonth().toISOString()
        patch.canceled_at = null
        patch.last_payment_id = String(payment.id)
      }
    } else {
      await settle()
      return NextResponse.json({ received: true, ignored: `tipo não tratado: ${type}` })
    }
  } catch (error) {
    /*
     * Falha ao reler. NÃO confirmamos o processamento e devolvemos 5xx de
     * propósito: o Mercado Pago reenvia a cada 15 minutos, e é melhor reprocessar
     * depois do que decidir acesso sem saber o estado real.
     */
    const detail = error instanceof MercadoPagoError ? error.message : 'erro desconhecido'
    return NextResponse.json(
      { error: `Não foi possível consultar o recurso no provedor: ${detail}` },
      { status: 502 },
    )
  }

  if (!preapprovalId) {
    await settle()
    return NextResponse.json({ received: true, ignored: 'sem assinatura associada' })
  }

  const { data: subscription } = await admin
    .from('subscriptions')
    .select('*')
    .eq('provider_subscription_id', preapprovalId)
    .maybeSingle()

  if (!subscription) {
    await settle()
    return NextResponse.json({ received: true, ignored: 'assinatura desconhecida' })
  }

  if (status) {
    await admin.from('subscriptions').update({ status, ...patch }).eq('id', subscription.id)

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

  await settle({ subscription_id: subscription.id })

  return NextResponse.json({ received: true, status: status ?? 'ignorado' })
}

/** Verificação manual da URL. O Mercado Pago notifica por POST. */
export async function GET() {
  return NextResponse.json({ ok: true, service: 'selah-mercadopago-webhook' })
}
