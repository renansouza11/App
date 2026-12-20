import { NextResponse, type NextRequest } from 'next/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { centsFromCakto, hasWebhookSecret, verifyWebhookSignature } from '@/lib/payments/cakto'
import type { SubscriptionStatus } from '@/types/database'

export const runtime = 'nodejs'
export const maxDuration = 60

/**
 * Webhook da Cakto.
 *
 * Esta rota é a ÚNICA fonte de verdade sobre pagamento. O checkout devolve
 * apenas uma URL; quem promove a assinatura a `active` é este arquivo, depois
 * de a Cakto confirmar a cobrança. O frontend nunca libera acesso por conta
 * própria.
 *
 * VERIFICAÇÃO DE ORIGEM
 * ---------------------
 * HMAC-SHA256 de `{timestamp}.{corpo cru}` com o segredo do webhook, conferido
 * contra `X-Cakto-Signature: v1=<hex>`. Sem `CAKTO_WEBHOOK_SECRET` a rota
 * responde 503 em vez de aceitar tudo: um webhook sem verificação é um
 * endpoint público capaz de liberar acesso pago de graça.
 *
 * O corpo da Cakto traz um campo `secret`. Ele NÃO é usado para autenticar —
 * ver a explicação em `verifyWebhookSignature`.
 *
 * REENTREGA: A CAKTO NÃO REENVIA UMA RESPOSTA DE ERRO
 * ---------------------------------------------------
 * É comum um provedor reentregar quando a resposta não é 200, e aí responder
 * 502 num erro de banco é seguro, porque o evento volta. A Cakto NÃO faz isso.
 * A documentação é explícita: a reentrega automática só acontece "quando a
 * entrega falha antes da resposta (rede ou timeout)", e resposta não-2xx "não
 * é retentada automaticamente".
 *
 * Consequência prática: um 500 daqui é uma confirmação de pagamento PERDIDA,
 * recuperável só por reenvio manual no painel. Isso molda duas decisões:
 *
 *   1. `processed_at` só é gravado no fim, depois de o efeito ter acontecido.
 *      O registro do evento entra antes (para auditoria), mas não conta como
 *      processado. Um reenvio manual de um evento que falhou no meio reprocessa
 *      de verdade, em vez de ser descartado como repetido;
 *
 *   2. o caminho é curto e sem chamada de rede. A Cakto corta a conexão em 8
 *      segundos; reler o pedido na API antes de liberar caberia no prazo em
 *      dia bom e estouraria em dia ruim.
 *
 * IDEMPOTÊNCIA
 * ------------
 * A Cakto não manda id por entrega. A documentação recomenda deduplicar pelo
 * `data.id` do pedido, então a chave é `cakto:{evento}:{data.id}` — o evento
 * entra na chave porque o mesmo pedido gera eventos diferentes ao longo da
 * vida da assinatura.
 *
 * ORDEM DOS EVENTOS
 * -----------------
 * Não é garantida. Por isso nenhuma transição aqui encurta um período já
 * concedido: `concederMes` só estende.
 */

/** Eventos que confirmam dinheiro recebido e liberam acesso. */
const EVENTOS_PAGOS = new Set([
  'purchase_approved',
  'subscription_created',
  'subscription_renewed',
  'subscription_late_recovered',
  'subscription_resumed',
])

/** Cobrança recusada ou atrasada: a assinatura existe, mas está em falta. */
const EVENTOS_EM_FALTA = new Set([
  'subscription_renewal_refused',
  'subscription_late',
  'purchase_refused',
])

/**
 * Pausada. O enum `subscription_status` não tem `paused`, e acrescentá-lo
 * mudaria o índice `subscriptions_one_live_per_family`. `past_due` é o mapa
 * honesto: a assinatura continua viva e existe cobrança pendente de
 * resolução. O acesso do período já pago é preservado, porque `past_due` está
 * entre os status que valem em `getSessionContext`.
 */
const EVENTOS_PAUSADOS = new Set(['subscription_paused'])

/** Fim do vínculo, sem devolução de dinheiro: acesso até o fim do período. */
const EVENTOS_CANCELADOS = new Set(['subscription_canceled'])

/**
 * Dinheiro devolvido ou perdido. Aqui o acesso cai NA HORA: o período deixa de
 * estar pago retroativamente, então manter acesso seria entregar o produto de
 * graça.
 */
const EVENTOS_REVERTIDOS = new Set(['refund', 'chargeback'])

/**
 * Pix de renovação gerado e ainda não pago. Não muda status: a assinatura
 * segue como está até pagar (vira `subscription_renewed`) ou atrasar (vira
 * `subscription_late`). Registrado para auditoria e nada mais.
 */
const EVENTOS_INFORMATIVOS = new Set([
  'subscription_renewal_pending',
  'pix_gerado',
  'boleto_gerado',
  'pix_expirado',
  'refund_requested',
  'dispute_defense_requested',
  'checkout_abandonment',
])

interface Envelope {
  event?: string
  data?: Record<string, unknown>
}

/**
 * O que guardamos de um evento.
 *
 * O corpo que a Cakto manda traz duas coisas que NÃO devem ficar no nosso
 * banco:
 *
 *   1. `secret`, no topo — é o segredo do webhook, o mesmo para todas as
 *      entregas. Guardar isso em `payment_events.payload` seria espalhar uma
 *      credencial por milhares de linhas de auditoria;
 *
 *   2. `data.customer`, com nome, e-mail, CPF e telefone de quem comprou. O
 *      SELAH não pede esses dados em lugar nenhum: eles são informados na
 *      página da Cakto. Copiá-los para cá só porque vieram no corpo seria
 *      recriar um cadastro que decidimos não ter. Quem precisar deles tem o
 *      painel da Cakto, que é a fonte.
 *
 * Fica o resto: evento, ids, valores, status, datas, método de pagamento — o
 * que serve para auditar uma cobrança e responder uma contestação.
 */
function payloadParaAuditoria(envelope: Envelope): Record<string, unknown> {
  const { data, ...resto } = envelope as Record<string, unknown> & { data?: Record<string, unknown> }
  delete (resto as Record<string, unknown>).secret

  if (!data || typeof data !== 'object') return resto

  const { customer, ...dadosLimpos } = data as Record<string, unknown>
  const clienteId =
    customer && typeof customer === 'object'
      ? ((customer as Record<string, unknown>).id ?? null)
      : null

  return { ...resto, data: { ...dadosLimpos, customer: clienteId ? { id: clienteId } : null } }
}

function texto(valor: unknown): string | null {
  if (typeof valor === 'string' && valor.trim()) return valor.trim()
  if (typeof valor === 'number' && Number.isFinite(valor)) return String(valor)
  return null
}

function umMesDepois(de: Date = new Date()) {
  const d = new Date(de)
  d.setMonth(d.getMonth() + 1)
  return d
}

/**
 * Estende o acesso por um mês, NUNCA encurta.
 *
 * Os eventos podem chegar fora de ordem: uma renovação pode ser entregue
 * depois de um evento mais antigo. Se recalculássemos sempre a partir de
 * agora, um evento atrasado tiraria dias já pagos de quem está em dia.
 */
function concederMes(atual: string | null | undefined): string {
  const novo = umMesDepois()
  if (!atual) return novo.toISOString()
  const vigente = new Date(atual)
  if (Number.isNaN(vigente.getTime())) return novo.toISOString()
  return (vigente > novo ? vigente : novo).toISOString()
}

export async function POST(request: NextRequest) {
  if (!hasWebhookSecret()) {
    return NextResponse.json(
      { error: 'Webhook sem segredo configurado; recusando por segurança.' },
      { status: 503 },
    )
  }

  // Corpo CRU, antes de qualquer parse: é sobre ele que o HMAC é calculado.
  const rawBody = await request.text()

  const confere = verifyWebhookSignature(
    rawBody,
    request.headers.get('x-cakto-timestamp'),
    request.headers.get('x-cakto-signature'),
  )
  if (!confere.ok) {
    return NextResponse.json({ error: 'Assinatura inválida.' }, { status: 401 })
  }

  let envelope: Envelope
  try {
    envelope = JSON.parse(rawBody) as Envelope
  } catch {
    return NextResponse.json({ error: 'Corpo ilegível.' }, { status: 400 })
  }

  const evento = texto(envelope.event)
  const dados = (envelope.data ?? {}) as Record<string, unknown>
  if (!evento) {
    return NextResponse.json({ error: 'Evento sem nome.' }, { status: 400 })
  }

  const pedidoId = texto(dados.id)
  const assinaturaBruta = dados.subscription
  const assinaturaProvedor =
    assinaturaBruta && typeof assinaturaBruta === 'object'
      ? texto((assinaturaBruta as Record<string, unknown>).id)
      : null
  const callback = texto(dados.callback)

  /*
   * `checkout_abandonment` não traz `data.id`, então não há chave de
   * deduplicação possível — e ele não muda estado nenhum. Aceitamos com 200
   * sem registrar, para a Cakto não ficar reentregando.
   */
  if (!pedidoId) {
    return NextResponse.json({ ok: true, ignorado: 'evento sem id de pedido' })
  }

  const chave = `cakto:${evento}:${pedidoId}`

  /*
   * A chave de serviço pode faltar numa instalação mal configurada. Sem este
   * guard, a exceção vira um 500 genérico e um stack trace — e como a Cakto
   * não reentrega resposta de erro, todo pagamento se perderia em silêncio,
   * com a causa escondida no log. Melhor dizer o que falta.
   */
  let admin: ReturnType<typeof createAdminClient>
  try {
    admin = createAdminClient()
  } catch {
    return NextResponse.json(
      {
        error:
          'Chave de serviço do banco ausente nesta instalação. O evento não foi processado; reenvie pelo painel da Cakto depois de configurar SUPABASE_SERVICE_ROLE_KEY.',
      },
      { status: 503 },
    )
  }

  // --- Já foi processado? ---------------------------------------------------
  const jaVisto = await admin
    .from('payment_events')
    .select('id, processed_at')
    .eq('event_id', chave)
    .maybeSingle()

  if (jaVisto.error) {
    return NextResponse.json(
      { error: 'Banco indisponível ao conferir o evento.' },
      { status: 502 },
    )
  }
  if (jaVisto.data?.processed_at) {
    return NextResponse.json({ ok: true, repetido: true })
  }

  if (!jaVisto.data) {
    const { error: insErro } = await admin.from('payment_events').insert({
      provider: 'cakto',
      event_id: chave,
      event_type: evento,
      payload: payloadParaAuditoria(envelope),
    })
    // Corrida com outra entrega do mesmo evento: a outra registrou primeiro.
    // Seguimos; o efeito abaixo é idempotente.
    if (insErro && insErro.code !== '23505') {
      return NextResponse.json(
        { error: 'Banco indisponível ao registrar o evento.' },
        { status: 502 },
      )
    }
  }

  // Eventos que não mudam estado: registra e encerra.
  if (EVENTOS_INFORMATIVOS.has(evento)) {
    await admin
      .from('payment_events')
      .update({ processed_at: new Date().toISOString() })
      .eq('event_id', chave)
    return NextResponse.json({ ok: true, informativo: true })
  }

  // --- De quem é este pagamento? -------------------------------------------
  /*
   * Duas vias, nesta ordem:
   *
   *   1. o token do `?callback=`, gravado em `checkout_intents` antes de mandar
   *      o comprador para a Cakto. É a via da PRIMEIRA cobrança;
   *
   *   2. o id da assinatura ou do pedido já gravados. É a via das RENOVAÇÕES,
   *      que não passam por checkout e por isso não têm callback.
   */
  let familyId: string | null = null
  let userId: string | null = null
  let planoAlvo: string | null = null
  let intentToken: string | null = null

  if (callback) {
    const intent = await admin
      .from('checkout_intents')
      .select('token, family_id, user_id, plan_id, consumed_at')
      .eq('token', callback)
      .maybeSingle()

    if (intent.error) {
      return NextResponse.json(
        { error: 'Banco indisponível ao resolver o checkout.' },
        { status: 502 },
      )
    }
    if (intent.data) {
      familyId = intent.data.family_id as string
      userId = intent.data.user_id as string
      planoAlvo = intent.data.plan_id as string
      intentToken = intent.data.token as string
    }
  }

  const existente = await admin
    .from('subscriptions')
    .select('id, family_id, user_id, plan_id, status, current_period_end, provider_subscription_id')
    .or(
      [
        assinaturaProvedor ? `provider_subscription_id.eq.${assinaturaProvedor}` : null,
        `provider_order_id.eq.${pedidoId}`,
      ]
        .filter(Boolean)
        .join(','),
    )
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle()

  if (existente.error) {
    return NextResponse.json(
      { error: 'Banco indisponível ao localizar a assinatura.' },
      { status: 502 },
    )
  }

  const linha = existente.data as
    | {
        id: string
        family_id: string
        user_id: string
        plan_id: string
        status: SubscriptionStatus
        current_period_end: string | null
        provider_subscription_id: string | null
      }
    | null

  if (!linha && !familyId) {
    /*
     * Nem callback utilizável nem assinatura conhecida. Pode ser uma venda
     * feita fora do app (link divulgado direto). Registramos como processado
     * para a Cakto parar de reentregar, mas NÃO inventamos a quem pertence:
     * liberar acesso por adivinhação (por e-mail, por exemplo) deixaria
     * qualquer um assumir a assinatura de outra pessoa.
     */
    await admin
      .from('payment_events')
      .update({ processed_at: new Date().toISOString() })
      .eq('event_id', chave)
    return NextResponse.json({ ok: true, semDestino: true })
  }

  const alvoFamilia = familyId ?? linha!.family_id
  const alvoUsuario = userId ?? linha!.user_id
  const alvoPlano = planoAlvo ?? linha!.plan_id

  const valorCentavos = centsFromCakto(dados.amount)
  const agora = new Date().toISOString()

  // --- Aplica a transição ---------------------------------------------------
  try {
    if (EVENTOS_PAGOS.has(evento)) {
      const fim = concederMes(linha?.current_period_end)

      if (linha) {
        const { error } = await admin
          .from('subscriptions')
          .update({
            plan_id: alvoPlano,
            pending_plan_id: null,
            status: 'active' as SubscriptionStatus,
            provider: 'cakto',
            provider_order_id: pedidoId,
            provider_subscription_id: assinaturaProvedor ?? linha.provider_subscription_id,
            last_payment_id: pedidoId,
            current_period_start: agora,
            current_period_end: fim,
            canceled_at: null,
          })
          .eq('id', linha.id)
        if (error) throw error
      } else {
        // Assinatura nova. Tentativas anteriores sem sucesso saem do caminho,
        // senão o índice de uma assinatura viva por família recusa a inserção.
        await admin
          .from('subscriptions')
          .update({ status: 'canceled' as SubscriptionStatus, canceled_at: agora })
          .eq('family_id', alvoFamilia)
          .in('status', ['pending', 'past_due'])

        const { error } = await admin.from('subscriptions').insert({
          family_id: alvoFamilia,
          user_id: alvoUsuario,
          plan_id: alvoPlano,
          status: 'active' as SubscriptionStatus,
          provider: 'cakto',
          provider_order_id: pedidoId,
          provider_subscription_id: assinaturaProvedor,
          last_payment_id: pedidoId,
          billing_type: texto(dados.paymentMethod),
          current_period_start: agora,
          current_period_end: fim,
        })
        if (error) throw error
      }
    } else if (EVENTOS_EM_FALTA.has(evento) || EVENTOS_PAUSADOS.has(evento)) {
      if (linha) {
        const { error } = await admin
          .from('subscriptions')
          .update({ status: 'past_due' as SubscriptionStatus, provider: 'cakto' })
          .eq('id', linha.id)
        if (error) throw error
      }
    } else if (EVENTOS_CANCELADOS.has(evento)) {
      if (linha) {
        /*
         * Cancelamento NÃO encurta o período já pago: `current_period_end` fica
         * como está e `getSessionContext` mantém o acesso até lá.
         */
        const { error } = await admin
          .from('subscriptions')
          .update({ status: 'canceled' as SubscriptionStatus, canceled_at: agora })
          .eq('id', linha.id)
        if (error) throw error
      }
    } else if (EVENTOS_REVERTIDOS.has(evento)) {
      if (linha) {
        // Dinheiro de volta: o período deixa de estar pago AGORA.
        const { error } = await admin
          .from('subscriptions')
          .update({
            status: 'canceled' as SubscriptionStatus,
            canceled_at: agora,
            current_period_end: agora,
          })
          .eq('id', linha.id)
        if (error) throw error
      }
    } else {
      // Evento desconhecido: registra e não age. Agir por adivinhação em cima
      // de um nome de evento que não conhecemos é pior do que não agir.
      await admin
        .from('payment_events')
        .update({ processed_at: agora })
        .eq('event_id', chave)
      return NextResponse.json({ ok: true, desconhecido: evento })
    }
  } catch {
    /*
     * A Cakto não reentrega resposta não-2xx, então este 502 significa evento
     * perdido até reenvio manual. `processed_at` continua nulo de propósito:
     * o reenvio manual reprocessa em vez de ser descartado como repetido.
     */
    return NextResponse.json(
      { error: 'Falha ao aplicar o evento. Reenvie pelo painel da Cakto.' },
      { status: 502 },
    )
  }

  // Consome a intenção: uso único.
  if (intentToken) {
    await admin
      .from('checkout_intents')
      .update({ consumed_at: agora, provider_order_id: pedidoId })
      .eq('token', intentToken)
      .is('consumed_at', null)
  }

  const { data: assinaturaFinal } = await admin
    .from('subscriptions')
    .select('id')
    .eq('family_id', alvoFamilia)
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle()

  await admin
    .from('payment_events')
    .update({
      processed_at: agora,
      subscription_id: assinaturaFinal?.id ?? null,
    })
    .eq('event_id', chave)

  return NextResponse.json({
    ok: true,
    evento,
    pedido: pedidoId,
    valorCentavos,
  })
}

/** Checagem de saúde: a Cakto permite testar a URL antes de salvar. */
export async function GET() {
  return NextResponse.json({
    ok: true,
    provider: 'cakto',
    segredoConfigurado: hasWebhookSecret(),
  })
}
